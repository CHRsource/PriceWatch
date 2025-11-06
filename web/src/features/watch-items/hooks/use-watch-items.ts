import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import type {
  CreateWatchItemPayload,
  PriceHistoryQueryParams,
  PriceHistoryResponse,
  UpdateWatchItemPayload,
} from "@/lib/api"
import { watchItemsAPI } from "@/lib/api"
import { handleApiError } from "@/lib/error-handler"
import type { WatchItemDisplay } from "@/lib/schemas/watch-item"

// Transform API response to include camelCase aliases
function transformWatchItem(item: any): WatchItemDisplay {
  return {
    ...item,
    productName: item.productName || item.product_name,
  }
}

// Query keys
export const watchItemsKeys = {
  all: ["watch-items"] as const,
  lists: () => [...watchItemsKeys.all, "list"] as const,
  list: (params?: Record<string, unknown>) => [...watchItemsKeys.lists(), params] as const,
  details: () => [...watchItemsKeys.all, "detail"] as const,
  detail: (id: string) => [...watchItemsKeys.details(), id] as const,
  histories: () => [...watchItemsKeys.all, "history"] as const,
  history: (id: string, params?: PriceHistoryQueryParams) =>
    [...watchItemsKeys.histories(), id, params] as const,
}

// Хук для получения списка watch items
export function useWatchItems(params?: {
  limit?: number
  offset?: number
  domain?: string
  status?: string
}) {
  return useQuery({
    queryKey: watchItemsKeys.list(params),
    queryFn: async () => {
      const data = await watchItemsAPI.getAll(params)
      return {
        ...data,
        items: data.items?.map(transformWatchItem) || [],
      }
    },
    staleTime: 30000, // 30 секунд
  })
}

// Хук для получения одного watch item
export function useWatchItem(id: string) {
  return useQuery({
    queryKey: watchItemsKeys.detail(id),
    queryFn: async () => {
      const data = await watchItemsAPI.getById(id)
      return transformWatchItem(data)
    },
    enabled: !!id,
  })
}

// Хук для создания watch item
export function useCreateWatchItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateWatchItemPayload) => watchItemsAPI.create(payload),
    onSuccess: async (data) => {
      queryClient.invalidateQueries({ queryKey: watchItemsKeys.lists() })
      toast.success("Наблюдение создано", {
        description: "Новое наблюдение успешно добавлено",
      })

      // Автоматически запускаем проверку цены для получения стартовой цены и названия продукта
      if (data?.id) {
        try {
          await watchItemsAPI.runCheck(data.id)
          // Инвалидируем запросы чтобы обновить данные после проверки
          setTimeout(() => {
            queryClient.invalidateQueries({ queryKey: watchItemsKeys.detail(data.id) })
            queryClient.invalidateQueries({ queryKey: watchItemsKeys.lists() })
          }, 2000) // Даем время на обработку проверки
        } catch (error) {
          // Не показываем ошибку пользователю, т.к. наблюдение уже создано
          console.error("Failed to run initial check:", error)
        }
      }
    },
    onError: (error: unknown) => {
      handleApiError(error, "Не удалось создать наблюдение")
    },
  })
}

// Хук для обновления watch item
export function useUpdateWatchItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateWatchItemPayload }) =>
      watchItemsAPI.update(id, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: watchItemsKeys.lists() })
      queryClient.invalidateQueries({ queryKey: watchItemsKeys.detail(variables.id) })
      toast.success("Наблюдение обновлено", {
        description: "Изменения успешно сохранены",
      })
    },
    onError: (error: unknown) => {
      handleApiError(error, "Не удалось обновить наблюдение")
    },
  })
}

// Хук для удаления watch item
export function useDeleteWatchItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => watchItemsAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: watchItemsKeys.lists() })
      toast.success("Наблюдение удалено", {
        description: "Наблюдение успешно удалено",
      })
    },
    onError: (error: unknown) => {
      handleApiError(error, "Не удалось удалить наблюдение")
    },
  })
}

// Хук для запуска проверки
export function useRunCheck() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => watchItemsAPI.runCheck(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: watchItemsKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: watchItemsKeys.lists() })
      // Инвалидируем историю для обновления графика после получения результатов
      queryClient.invalidateQueries({ queryKey: watchItemsKeys.histories() })
      toast.success("Проверка запущена", {
        description: "Результаты будут доступны через несколько секунд",
      })
    },
    onError: (error: unknown) => {
      handleApiError(error, "Не удалось запустить проверку")
    },
  })
}

// Хук для получения истории проверок цены
export function useWatchItemHistory(id: string, params?: PriceHistoryQueryParams) {
  return useQuery<PriceHistoryResponse>({
    queryKey: watchItemsKeys.history(id, params),
    queryFn: async () => {
      const data = await watchItemsAPI.getHistory(id, params)
      return data
    },
    enabled: !!id,
    staleTime: 60000, // 1 минута
  })
}

// Хук для параллельной загрузки истории цен для списка товаров
export function useWatchItemsHistory(itemIds: string[], params?: PriceHistoryQueryParams) {
  return useQueries({
    queries: itemIds.map((id) => ({
      queryKey: watchItemsKeys.history(id, params),
      queryFn: async () => {
        const data = await watchItemsAPI.getHistory(id, params)
        return data
      },
      enabled: !!id,
      staleTime: 60000, // 1 минута
    })),
  })
}
