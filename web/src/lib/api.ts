import axios, { type InternalAxiosRequestConfig } from "axios"

import { config } from "@/lib/config"

const API_URL = config.VITE_API_URL

// Custom event for auth failures
export const AUTH_FAILURE_EVENT = "auth:failure"

export function emitAuthFailure() {
  window.dispatchEvent(new Event(AUTH_FAILURE_EVENT))
}

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // Enable sending cookies with requests
})

// Перехватчик запросов для добавления JWT токена
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = sessionStorage.getItem("access_token")

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Перехватчик ответов для обработки 401 ошибок
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // Если получили 401 и еще не пытались обновить токен
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      const refreshToken = sessionStorage.getItem("refresh_token")

      if (refreshToken) {
        try {
          const response = await axios.post(`${API_URL}/auth/refresh`, {
            refresh_token: refreshToken,
          })

          const { access_token, refresh_token: newRefreshToken } = response.data

          sessionStorage.setItem("access_token", access_token)
          sessionStorage.setItem("refresh_token", newRefreshToken)

          originalRequest.headers.Authorization = `Bearer ${access_token}`
          return apiClient(originalRequest)
        } catch (refreshError) {
          // Если refresh не удался, очищаем токены и вызываем событие
          sessionStorage.removeItem("access_token")
          sessionStorage.removeItem("refresh_token")
          emitAuthFailure()
          return Promise.reject(refreshError)
        }
      } else {
        // Нет refresh токена - вызываем событие
        emitAuthFailure()
      }
    }

    return Promise.reject(error)
  }
)

// API методы для аутентификации
export const authAPI = {
  login: async (email: string, password: string) => {
    // Use cookie-based auth for SSE support
    const response = await apiClient.post("/auth/login?use_cookies=true", {
      email,
      password,
    })
    return response.data
  },

  register: async (email: string, password: string, timezone: string) => {
    const response = await apiClient.post("/auth/register", { email, password, timezone })
    return response.data
  },

  logout: async () => {
    // Согласно спецификации: 200 с телом { message: "Успешный выход" }
    // Но клиент должен допускать и 204 без тела для совместимости
    await apiClient.post("/auth/logout")
  },

  requestPasswordReset: async (email: string) => {
    await apiClient.post("/auth/password/reset-request", { email })
  },

  resetPassword: async (email: string, code: string, newPassword: string) => {
    await apiClient.post("/auth/password/reset", {
      email,
      code,
      new_password: newPassword,
    })
  },
}

// API методы для пользователя
export interface UserProfile {
  user_id: string
  email: string
  timezone: string
  name?: string
  quotas: {
    max_watch_items: number
    max_manual_checks_per_day: number
  }
}

export const userAPI = {
  getProfile: async () => {
    const response = await apiClient.get<UserProfile>("/me")
    return response.data
  },

  updateProfile: async (data: { timezone?: string; name?: string }) => {
    const response = await apiClient.patch<UserProfile>("/me", data)
    return response.data
  },

  deleteAccount: async () => {
    await apiClient.delete("/me")
  },
}

// API методы для watch items
// Updated to match Swagger spec with flat threshold fields
export interface CreateWatchItemPayload {
  url: string
  domain: string
  threshold_mode: "below" | "change_pct" | "in_stock"
  threshold_value?: number
  threshold_currency?: string
  threshold_percent?: number
  check_interval_min: number
}

export interface UpdateWatchItemPayload {
  url?: string
  domain?: string
  threshold_mode?: "below" | "change_pct" | "in_stock"
  threshold_value?: number
  threshold_currency?: string
  threshold_percent?: number
  check_interval_min?: number
  status?: "active" | "paused" | "pending" | "running"
}

// Параметры запроса истории цен
export interface PriceHistoryQueryParams {
  offset?: number
  limit?: number
  from?: string // ISO date string
  to?: string // ISO date string
  sort?: string // Например: "checked_at:desc"
}

// Запись истории цен из API
export interface PriceHistoryItem {
  id: string
  watch_item_id: string
  price?: number
  currency?: string
  in_stock: boolean
  checked_at: string
  product_name?: string
  error_message?: string
  snapshot_path?: string
}

// Ответ API с пагинацией
export interface PriceHistoryResponse {
  items: PriceHistoryItem[]
  total: number
}

// Упрощенная точка для графиков (результат трансформации)
export interface PricePoint {
  ts: string
  price: number
  in_stock?: boolean
}

export const watchItemsAPI = {
  getAll: async (params?: {
    limit?: number
    offset?: number
    domain?: string
    status?: string
  }) => {
    const response = await apiClient.get("/watch-items", { params })
    return response.data
  },

  getById: async (id: string) => {
    const response = await apiClient.get(`/watch-items/${id}`)
    return response.data
  },

  create: async (payload: CreateWatchItemPayload) => {
    const response = await apiClient.post("/watch-items", payload)
    return response.data
  },

  update: async (id: string, payload: UpdateWatchItemPayload) => {
    const response = await apiClient.patch(`/watch-items/${id}`, payload)
    return response.data
  },

  delete: async (id: string) => {
    await apiClient.delete(`/watch-items/${id}`)
  },

  runCheck: async (id: string) => {
    const response = await apiClient.post(`/watch-items/${id}/check`)
    return response.data
  },

  getHistory: async (id: string, params?: PriceHistoryQueryParams) => {
    const response = await apiClient.get<PriceHistoryResponse>(`/watch-items/${id}/history`, {
      params,
    })
    return response.data
  },
}

// API методы для sources
export interface SourceDomain {
  domain: string
  has_llm_selectors: boolean
  success_ratio_24h: number
  avg_latency_ms: number
  status: "ok" | "throttled" | "disabled"
}

export interface SourceDetail {
  domain: string
  price_selectors: string[]
  availability_selectors: string[]
  currency_hints: string[]
  selectors_source: "llm" | "manual"
  llm_confidence: number
  last_updated: string
}

export const sourcesAPI = {
  getAll: async () => {
    const response = await apiClient.get<SourceDomain[]>("/sources")
    return response.data
  },

  getByDomain: async (domain: string) => {
    const response = await apiClient.get<SourceDetail>(`/sources/${domain}`)
    return response.data
  },
}

// API методы для уведомлений
export interface NotificationPreferences {
  channels: {
    email: boolean
    telegram: boolean
  }
  quiet_hours?: {
    from: string
    to: string
  }
  anti_jitter: {
    min_change_percent: number
    min_interval_hours: number
  }
}

export interface UpdateNotificationPreferences {
  channels?: {
    email?: boolean
    telegram?: boolean
  }
  quiet_hours?: {
    from: string
    to: string
  } | null
  anti_jitter?: {
    min_change_percent?: number
    min_interval_hours?: number
  }
}

export interface TelegramLinkRequest {
  deepLink: string
}

export const notificationAPI = {
  getPreferences: async () => {
    const response = await apiClient.get<NotificationPreferences>("/notifications/prefs")
    return response.data
  },

  updatePreferences: async (data: UpdateNotificationPreferences) => {
    const response = await apiClient.patch<NotificationPreferences>("/notifications/prefs", data)
    return response.data
  },

  requestTelegramLink: async () => {
    const response = await apiClient.post<TelegramLinkRequest>("/notifications/telegram/link-request")
    return response.data
  },

  sendTestNotification: async () => {
    const response = await apiClient.post("/notifications/test")
    return response.data
  },

  sendTestTelegram: async () => {
    const response = await apiClient.post("/notifications/telegram/test")
    return response.data
  },
}

// API методы для health checks
export const healthAPI = {
  checkHealth: async () => {
    const response = await apiClient.get("/health")
    return response.data
  },

  checkReadiness: async () => {
    const response = await apiClient.get("/health/ready")
    return response.data
  },

  getMetrics: async () => {
    const response = await apiClient.get("/health/metrics", {
      responseType: "text",
    })
    return response.data
  },
}
