import { AxiosError } from "axios"
import { type ExternalToast, toast } from "sonner"

/**
 * Centralized error handling and toast notifications
 */

export interface ApiError {
  message: string
  status?: number
  code?: string
  details?: Record<string, unknown>
}

/**
 * Toast notification helpers
 */
export const toastHelpers = {
  success: (message: string, description?: string) => {
    toast.success(message, {
      description,
      duration: 4000,
    })
  },

  error: (message: string, description?: string) => {
    toast.error(message, {
      description,
      duration: 5000,
    })
  },

  info: (message: string, description?: string) => {
    toast.info(message, {
      description,
      duration: 4000,
    })
  },

  warning: (message: string, description?: string) => {
    toast.warning(message, {
      description,
      duration: 4000,
    })
  },

  loading: (message: string, description?: string) => {
    return toast.loading(message, {
      description,
    })
  },

  promise: <T>(
    promise: Promise<T>,
    options: {
      loading: string
      success: string | ((data: T) => string)
      error: string | ((error: unknown) => string)
      description?: ExternalToast["description"]
    }
  ) => {
    return toast.promise(promise, options)
  },
}

export function normalizeError(error: unknown): ApiError {
  if (error instanceof AxiosError) {
    const status = error.response?.status
    // Извлекаем сообщение из error.message согласно спецификации API
    const message =
      error.response?.data?.error?.message || error.response?.data?.message || error.message
    const code = error.response?.data?.error?.code || error.response?.data?.code || error.code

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

export function handleApiError(
  error: unknown,
  customMessage?: string,
  skipToast = false
): ApiError {
  const normalizedError = normalizeError(error)

  // Show toast notification unless explicitly skipped
  if (!skipToast) {
    toast.error(customMessage || normalizedError.message, {
      description: normalizedError.status ? `Код: ${normalizedError.status}` : undefined,
    })
  }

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
