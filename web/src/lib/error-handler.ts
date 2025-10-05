import { AxiosError } from "axios"
import { toast } from "sonner"

/**
 * Centralized error handling
 */

export interface ApiError {
  message: string
  status?: number
  code?: string
  details?: Record<string, unknown>
}

export function normalizeError(error: unknown): ApiError {
  if (error instanceof AxiosError) {
    const status = error.response?.status
    const message = error.response?.data?.message || error.message
    const code = error.response?.data?.code || error.code

    return {
      message: message || "Произошла ошибка при выполнении запроса",
      status,
      code,
      details: error.response?.data,
    }
  }

  if (error instanceof Error) {
    return {
      message: error.message,
    }
  }

  return {
    message: "Неизвестная ошибка",
  }
}

export function handleApiError(error: unknown, customMessage?: string): ApiError {
  const normalizedError = normalizeError(error)

  // Show toast notification
  toast.error(customMessage || normalizedError.message, {
    description: normalizedError.status ? `Код: ${normalizedError.status}` : undefined,
  })

  return normalizedError
}

/**
 * Get user-friendly error message based on status code
 */
export function getErrorMessage(status?: number): string {
  switch (status) {
    case 400:
      return "Неверные данные запроса"
    case 401:
      return "Требуется авторизация"
    case 403:
      return "Доступ запрещён"
    case 404:
      return "Ресурс не найден"
    case 409:
      return "Конфликт данных"
    case 429:
      return "Слишком много запросов. Попробуйте позже"
    case 500:
      return "Ошибка сервера"
    case 503:
      return "Сервис временно недоступен"
    default:
      return "Произошла ошибка"
  }
}
