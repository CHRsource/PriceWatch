import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef } from "react"

import { config } from "@/lib/config"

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
  }
  error?: string
}

interface WatchItemUpdateEvent {
  type: "watchItem:update"
  watchItemId: string
  status: "active" | "paused" | "pending" | "running"
}

interface PriceHistoryEvent {
  type: "priceHistory:new"
  watchItemId: string
  price: number
  inStock: boolean
  checkedAt: string
}

type JobEvent = JobStatusEvent | WatchItemUpdateEvent | PriceHistoryEvent

/**
 * Хук для подключения к SSE событиям обновления статусов товаров
 * Автоматически обновляет кэш React Query при получении событий
 * 
 * Требует настройки:
 * 1. Установить VITE_ENABLE_SSE=true в .env
 * 2. Настроить бэкенд для чтения JWT из query параметра или использовать cookie auth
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

    const token = sessionStorage.getItem("access_token")
    if (!token) {
      console.log("SSE: No auth token available, skipping connection")
      return
    }

    // Формируем URL для SSE
    const baseUrl = config.VITE_API_URL
    const url = watchItemId
      ? `${baseUrl}/job-events/stream?watchItemId=${watchItemId}`
      : `${baseUrl}/job-events/stream`

    // EventSource не поддерживает кастомные заголовки напрямую
    // ВРЕМЕННОЕ РЕШЕНИЕ: токен в query параметре (требует настройки на бэкенде)
    // TODO: Настроить бэкенд для чтения токена из query параметра
    // или использовать cookie-based auth для SSE
    const urlWithAuth = `${url}${watchItemId ? "&" : "?"}token=${token}`

    console.log("SSE: Attempting to connect to", baseUrl + "/job-events/stream")

    let reconnectAttempts = 0
    const maxReconnectAttempts = 3

    const eventSource = new EventSource(urlWithAuth)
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
            // Обновляем списки товаров при изменении статуса
            queryClient.invalidateQueries({ queryKey: watchItemsKeys.lists() })
            if (data.watchItemId) {
              queryClient.invalidateQueries({
                queryKey: watchItemsKeys.detail(data.watchItemId),
              })
            }
            break

          case "watchItem:update":
            // Обновляем конкретный товар
            queryClient.invalidateQueries({ queryKey: watchItemsKeys.lists() })
            queryClient.invalidateQueries({
              queryKey: watchItemsKeys.detail(data.watchItemId),
            })
            break

          case "priceHistory:new":
            // Обновляем данные о ценах
            queryClient.invalidateQueries({ queryKey: watchItemsKeys.lists() })
            queryClient.invalidateQueries({
              queryKey: watchItemsKeys.detail(data.watchItemId),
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
