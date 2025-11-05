// Watch items endpoints моки
import { http, HttpResponse } from "msw"

import type { Threshold, WatchItem } from "../db"
import { db } from "../db"

type CreateWatchItemPayload = {
  url: string
  domain: string
  threshold_mode: "below" | "change_pct" | "in_stock"
  threshold_value?: number
  threshold_currency?: string
  threshold_percent?: number
  check_interval_min: number
}

type UpdateWatchItemPayload = {
  url?: string
  domain?: string
  threshold_mode?: "below" | "change_pct" | "in_stock"
  threshold_value?: number
  threshold_currency?: string
  threshold_percent?: number
  check_interval_min?: number
  status?: "active" | "paused"
}

const API_URL = import.meta.env.VITE_API_URL || "/api/v1"

// Вспомогательная функция для преобразования внутреннего формата в API формат
// и добавления display полей
function enrichWatchItem(item: WatchItem) {
  const history = db.getPriceHistory(item.id, "raw")
  const lastPoint = history[history.length - 1]
  const previousPoint = history[history.length - 2]

  // Извлекаем название товара из URL (в реальности это парсер делает)
  const productName = item.url.includes("xiaomi")
    ? "Xiaomi 13T 256GB"
    : item.url.includes("wildberries")
      ? "Товар с Wildberries"
      : `Товар с ${item.domain}`

  // Преобразуем вложенный threshold в плоский формат API
  const flatThreshold: {
    threshold_mode: "below" | "change_pct" | "in_stock"
    threshold_value?: number
    threshold_currency?: string
    threshold_percent?: number
  } =
    item.threshold.mode === "below"
      ? {
          threshold_mode: "below",
          threshold_value: item.threshold.value,
          threshold_currency: item.threshold.currency,
        }
      : item.threshold.mode === "change_pct"
        ? {
            threshold_mode: "change_pct",
            threshold_percent: item.threshold.percent,
          }
        : { threshold_mode: "in_stock" }

  return {
    id: item.id,
    url: item.url,
    domain: item.domain,
    ...flatThreshold,
    check_interval_min: item.check_every_minutes,
    status: item.status,
    created_at: item.created_at,
    updated_at: item.updated_at,
    last_checked_at: item.last_checked_at,
    // Display fields
    productName,
    currentPrice: lastPoint?.price,
    previousPrice: previousPoint?.price || lastPoint?.price,
    currency: "RUB",
    inStock: item.type === "availability" ? true : true,
    notificationCount: db.notifications.filter((n) => n.watch_item_id === item.id).length,
  }
}

export const watchItemsHandlers = [
  // GET /watch-items
  http.get(`${API_URL}/watch-items`, ({ request }) => {
    const url = new URL(request.url)
    const limit = parseInt(url.searchParams.get("limit") || "20")
    const offset = parseInt(url.searchParams.get("offset") || "0")
    const domain = url.searchParams.get("domain")
    const status = url.searchParams.get("status")

    let items = db.watchItems
    if (domain) items = items.filter((i) => i.domain === domain)
    if (status) items = items.filter((i) => i.status === status)

    const paginated = items.slice(offset, offset + limit)

    // Обогащаем данные для отображения
    const enrichedItems = paginated.map(enrichWatchItem)

    return HttpResponse.json({
      items: enrichedItems,
      total: items.length,
    })
  }),

  // POST /watch-items
  http.post(`${API_URL}/watch-items`, async ({ request }) => {
    const body = (await request.json()) as CreateWatchItemPayload

    // Transform new API format to internal format
    let threshold: Threshold
    if (body.threshold_mode === "below") {
      threshold = {
        mode: "below",
        value: body.threshold_value!,
        currency: body.threshold_currency || "RUB",
      }
    } else if (body.threshold_mode === "change_pct") {
      threshold = {
        mode: "change_pct",
        percent: body.threshold_percent!,
      }
    } else {
      threshold = { mode: "in_stock" }
    }

    // Determine type from threshold_mode
    const type: WatchItem["type"] = body.threshold_mode === "in_stock" ? "availability" : "price"

    const item = db.createWatchItem({
      url: body.url,
      type,
      threshold,
      check_every_minutes: body.check_interval_min,
      save_snapshots: true, // Default value since it's not in the new spec
    })

    // Generate initial price history for new items
    if (type === "price") {
      const initialPrice = body.threshold_mode === "below" ? body.threshold_value! * 1.2 : 10000
      db.generatePriceHistory(item.id, initialPrice, initialPrice, 1)
    }

    // Enrich the response with display fields
    return HttpResponse.json(enrichWatchItem(item), { status: 201 })
  }),

  // GET /watch-items/:id
  http.get(`${API_URL}/watch-items/:id`, ({ params }) => {
    const item = db.watchItems.find((i) => i.id === params.id)

    if (!item) {
      return HttpResponse.json(
        { error: { code: "not_found", message: "Watch item not found" } },
        { status: 404 }
      )
    }

    return HttpResponse.json(enrichWatchItem(item))
  }),

  // PATCH /watch-items/:id
  http.patch(`${API_URL}/watch-items/:id`, async ({ params, request }) => {
    const body = (await request.json()) as UpdateWatchItemPayload
    const item = db.watchItems.find((i) => i.id === params.id)

    if (!item) {
      return HttpResponse.json(
        { error: { code: "not_found", message: "Watch item not found" } },
        { status: 404 }
      )
    }

    // Transform new API format to internal format
    const updates: Partial<WatchItem> = {
      updated_at: new Date().toISOString(),
    }

    if (body.url) updates.url = body.url
    if (body.domain) updates.domain = body.domain
    if (body.status) updates.status = body.status
    if (body.check_interval_min) updates.check_every_minutes = body.check_interval_min

    if (body.threshold_mode) {
      if (body.threshold_mode === "below") {
        updates.threshold = {
          mode: "below",
          value: body.threshold_value!,
          currency: body.threshold_currency || "RUB",
        }
        updates.type = "price"
      } else if (body.threshold_mode === "change_pct") {
        updates.threshold = {
          mode: "change_pct",
          percent: body.threshold_percent!,
        }
        updates.type = "price"
      } else {
        updates.threshold = { mode: "in_stock" }
        updates.type = "availability"
      }
    }

    Object.assign(item, updates)
    // Enrich the response with display fields
    return HttpResponse.json(enrichWatchItem(item))
  }),

  // DELETE /watch-items/:id
  http.delete(`${API_URL}/watch-items/:id`, ({ params }) => {
    const index = db.watchItems.findIndex((i) => i.id === params.id)

    if (index === -1) {
      return HttpResponse.json(
        { error: { code: "not_found", message: "Watch item not found" } },
        { status: 404 }
      )
    }

    db.watchItems.splice(index, 1)
    return HttpResponse.json(null, { status: 204 })
  }),

  // POST /watch-items/:id/check
  http.post(`${API_URL}/watch-items/:id/check`, ({ params }) => {
    const item = db.watchItems.find((i) => i.id === params.id)

    if (!item) {
      return HttpResponse.json(
        { error: { code: "not_found", message: "Watch item not found" } },
        { status: 404 }
      )
    }

    // Симулируем запуск проверки
    item.last_checked_at = new Date().toISOString()
    return HttpResponse.json(null, { status: 202 })
  }),

  // GET /watch-items/:id/history
  http.get(`${API_URL}/watch-items/:id/history`, ({ params, request }) => {
    const url = new URL(request.url)
    const aggParam = url.searchParams.get("agg") ?? "raw"
    const allowedAgg = new Set(["raw", "hour", "day"])
    const agg = allowedAgg.has(aggParam) ? (aggParam as "raw" | "hour" | "day") : "raw"

    const history = db.getPriceHistory(params.id as string, agg)

    return HttpResponse.json({
      item_id: params.id,
      currency: "RUB",
      points: history,
    })
  }),

  // GET /watch-items/:id/snapshots
  http.get(`${API_URL}/watch-items/:id/snapshots`, ({ params }) => {
    const snapshots = db.getSnapshots(params.id as string)

    return HttpResponse.json({ snapshots })
  }),
]
