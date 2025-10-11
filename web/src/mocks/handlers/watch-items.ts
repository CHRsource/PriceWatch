// Watch items endpoints моки
import { http, HttpResponse } from "msw"

import type { Threshold, WatchItem } from "../db"
import { db } from "../db"

type CreateWatchItemPayload = {
  url: string
  type: WatchItem["type"]
  threshold: Threshold
  check_every_minutes: number
  save_snapshots: boolean
}

type UpdateWatchItemPayload = Partial<
  Pick<
    WatchItem,
    "url" | "type" | "threshold" | "check_every_minutes" | "save_snapshots" | "status"
  >
>

const API_URL = import.meta.env.VITE_API_URL || "/api/v1"

// Вспомогательная функция для добавления display полей к WatchItem
// В реальном API это бы делал сервер, добавляя данные из истории цен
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

  return {
    ...item,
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

    const item = db.createWatchItem(body)
    return HttpResponse.json(item, { status: 201 })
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

    Object.assign(item, body, { updated_at: new Date().toISOString() })
    return HttpResponse.json(item)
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
