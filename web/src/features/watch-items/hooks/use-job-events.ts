import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef } from "react"

import { config } from "@/lib/config"
import type { WatchItemDisplay } from "@/lib/schemas/watch-item"

import { watchItemsKeys } from "./use-watch-items"

interface JobStatusEvent {
  type: "job:status"
  jobId: string
  watchItemId: string
  status: "running" | "done" | "failed"
  result?: {
    price?: string
    in_stock?: boolean
    duration_ms?: number
    screenshot_size?: number
    parsed_at?: string
    error?: string
    product_name?: string
  }
  error?: string
}

interface WatchItemUpdateEvent {
  type: "watchItem:update"
  watchItemId: string
  status: "active" | "paused" | "pending" | "running"
  data?: {
    status: string
    lastCheckedAt?: string
  }
}

interface PriceHistoryEvent {
  type: "priceHistory:new"
  watchItemId: string
  price: number
  inStock: boolean
  checkedAt: string
  productName?: string
}

type JobEvent = JobStatusEvent | WatchItemUpdateEvent | PriceHistoryEvent

type WatchItemCacheEntry =
  | (WatchItemDisplay & { last_error?: string; [key: string]: unknown })
  | null

interface WatchItemsListQueryData {
  items: WatchItemCacheEntry[]
  total: number
  [key: string]: unknown
}

type WatchItemUpdater = (item: WatchItemCacheEntry) => WatchItemCacheEntry

type WatchItemPatch = Partial<Exclude<WatchItemCacheEntry, null>> & Record<string, unknown>

function parsePriceValue(value?: string | number | null): number | undefined {
  if (value === null || value === undefined) return undefined
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined
  }

  const match = value.match(/[\d\s.,]+/)
  if (!match) return undefined

  const normalized = match[0].replace(/\s+/g, "").replace(",", ".")
  const parsed = Number.parseFloat(normalized)

  return Number.isNaN(parsed) ? undefined : parsed
}

function updateWatchItemCache(
  queryClient: ReturnType<typeof useQueryClient>,
  watchItemId: string,
  updater: WatchItemUpdater
) {
  queryClient.setQueriesData<WatchItemsListQueryData | undefined>(
    { queryKey: watchItemsKeys.lists() },
    (oldData) => {
      if (!oldData || !Array.isArray(oldData.items)) return oldData

      let changed = false
      const items = oldData.items.map((item) => {
        if (!item || item.id !== watchItemId) return item

        const updated = updater(item)
        if (updated !== item) {
          changed = true
          return updated
        }

        return item
      })

      if (!changed) return oldData

      return { ...oldData, items }
    }
  )

  queryClient.setQueryData<WatchItemCacheEntry | undefined>(
    watchItemsKeys.detail(watchItemId),
    (oldDetail) => {
      if (!oldDetail) return oldDetail

      const updated = updater(oldDetail)
      return updated
    }
  )
}

/**
 * Хук для подключения к SSE событиям обновления статусов товаров
 * Автоматически обновляет кэш React Query при получении событий
 *
 * Использует cookie-based authentication для безопасного подключения к SSE
 *
 * Требует настройки:
 * 1. Установить VITE_ENABLE_SSE=true в .env
 * 2. Войти в систему с use_cookies=true (автоматически при login)
 */
export function useJobEvents(watchItemId?: string) {
  const queryClient = useQueryClient()
  const eventSourceRef = useRef<EventSource | null>(null)

  useEffect(() => {
    // Проверяем, включен ли SSE
    if (!config.VITE_ENABLE_SSE) {
      console.log("SSE: Disabled by configuration. Set VITE_ENABLE_SSE=true to enable.")
      return
    }

    // Формируем URL для SSE
    const baseUrl = config.VITE_API_URL
    const url = watchItemId
      ? `${baseUrl}/job-events/stream?watchItemId=${watchItemId}`
      : `${baseUrl}/job-events/stream`

    console.log("SSE: Attempting to connect to", baseUrl + "/job-events/stream")

    let reconnectAttempts = 0
    const maxReconnectAttempts = 3

    // Use cookie-based authentication with withCredentials
    const eventSource = new EventSource(url, {
      withCredentials: true,
    })
    eventSourceRef.current = eventSource

    eventSource.onopen = () => {
      console.log("SSE: Connected successfully")
      reconnectAttempts = 0
    }

    eventSource.onmessage = (event) => {
      try {
        const data: JobEvent = JSON.parse(event.data)
        console.log("SSE: Received event", data.type)

        switch (data.type) {
          case "job:status":
            if (data.watchItemId) {
              updateWatchItemCache(queryClient, data.watchItemId, (item) => {
                if (!item) return item
                const patch: WatchItemPatch = {}

                if (item?.status !== data.status) {
                  if (data.status === "running") {
                    patch.status = "running"
                  } else if (item?.status !== "active") {
                    patch.status = "active"
                  }
                }

                const result = data.result
                if (result && (data.status === "done" || data.status === "failed")) {
                  const parsedAt = result.parsed_at ?? new Date().toISOString()
                  if (item?.last_checked_at !== parsedAt) {
                    patch.last_checked_at = parsedAt
                  }

                  const priceValue = parsePriceValue(result.price)
                  if (priceValue !== undefined && item?.currentPrice !== priceValue) {
                    if (item?.currentPrice !== undefined) {
                      patch.previousPrice = item.currentPrice
                    } else if (item?.previousPrice === undefined) {
                      patch.previousPrice = priceValue
                    }
                    patch.currentPrice = priceValue
                  }

                  if (typeof result.in_stock === "boolean" && item?.inStock !== result.in_stock) {
                    patch.inStock = result.in_stock
                  }

                  if (result.product_name && item?.productName !== result.product_name) {
                    patch.productName = result.product_name
                  }

                  if (result.error && item?.last_error !== result.error) {
                    patch.last_error = result.error
                  }
                }

                if (Object.keys(patch).length === 0) {
                  return item
                }

                return {
                  ...item,
                  ...patch,
                }
              })
            }

            // Обновляем списки товаров при изменении статуса
            queryClient.invalidateQueries({ queryKey: watchItemsKeys.lists() })
            if (data.watchItemId) {
              queryClient.invalidateQueries({ queryKey: watchItemsKeys.detail(data.watchItemId) })
            }
            break

          case "watchItem:update":
            updateWatchItemCache(queryClient, data.watchItemId, (item: WatchItemCacheEntry) => {
              if (!item) return item
              const patch: WatchItemPatch = {}

              if (item?.status !== data.status) {
                patch.status = data.status
              }

              const lastCheckedAt = data.data?.lastCheckedAt
              if (lastCheckedAt && item?.last_checked_at !== lastCheckedAt) {
                patch.last_checked_at = lastCheckedAt
              }

              if (Object.keys(patch).length === 0) {
                return item
              }

              return {
                ...item,
                ...patch,
              }
            })

            // Обновляем конкретный товар
            queryClient.invalidateQueries({ queryKey: watchItemsKeys.lists() })
            queryClient.invalidateQueries({
              queryKey: watchItemsKeys.detail(data.watchItemId),
            })
            break

          case "priceHistory:new":
            updateWatchItemCache(queryClient, data.watchItemId, (item) => {
              if (!item) return item
              const patch: WatchItemPatch = {}

              if (typeof data.price === "number" && item?.currentPrice !== data.price) {
                if (item?.currentPrice !== undefined) {
                  patch.previousPrice = item.currentPrice
                } else if (item?.previousPrice === undefined) {
                  patch.previousPrice = data.price
                }
                patch.currentPrice = data.price
              }

              if (typeof data.inStock === "boolean" && item?.inStock !== data.inStock) {
                patch.inStock = data.inStock
              }

              if (data.productName && item?.productName !== data.productName) {
                patch.productName = data.productName
              }

              if (data.checkedAt && item?.last_checked_at !== data.checkedAt) {
                patch.last_checked_at = data.checkedAt
              }

              if (Object.keys(patch).length === 0) {
                return item
              }

              return {
                ...item,
                ...patch,
              }
            })

            // Обновляем данные о ценах
            queryClient.invalidateQueries({ queryKey: watchItemsKeys.lists() })
            queryClient.invalidateQueries({
              queryKey: watchItemsKeys.detail(data.watchItemId),
            })
            // Инвалидируем историю цен для обновления графика
            queryClient.invalidateQueries({
              queryKey: watchItemsKeys.histories(),
            })
            break
        }
      } catch (error) {
        console.error("SSE: Error parsing event:", error)
      }
    }

    eventSource.onerror = () => {
      reconnectAttempts++

      if (reconnectAttempts >= maxReconnectAttempts) {
        console.warn(
          `SSE: Connection failed after ${maxReconnectAttempts} attempts. ` +
            "Real-time updates disabled. Using polling fallback."
        )
        eventSource.close()
      } else {
        console.warn(`SSE: Connection error (attempt ${reconnectAttempts}/${maxReconnectAttempts})`)
      }
    }

    // Cleanup при размонтировании
    return () => {
      if (eventSourceRef.current) {
        console.log("SSE: Disconnecting")
        eventSourceRef.current.close()
        eventSourceRef.current = null
      }
    }
  }, [watchItemId, queryClient])
}
