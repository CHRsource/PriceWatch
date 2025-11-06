import { z } from "zod"

// Схема WatchItem согласно новой API спецификации (плоский формат)
export const watchItemSchema = z.object({
  id: z.string(),
  url: z.string(),
  domain: z.string(),
  threshold_mode: z.enum(["below", "change_pct", "in_stock"]),
  threshold_value: z.number().optional(),
  threshold_currency: z.string().optional(),
  threshold_percent: z.number().optional(),
  check_interval_min: z.number(),
  status: z.enum(["active", "paused", "pending", "running"]),
  reference_price: z.number().nullable().optional(),
  reference_price_updated_at: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
  last_checked_at: z.string().nullable(),
  product_name: z.string().nullable().optional(),
})

export type WatchItem = z.infer<typeof watchItemSchema>

// DTO для отображения в таблице (расширенная информация)
// Это данные которые приходят с сервера для удобства отображения
export interface WatchItemDisplay extends WatchItem {
  productName?: string // Alias for product_name (camelCase for UI convenience)
  currentPrice?: number // Последняя цена из history
  previousPrice?: number // Предыдущая цена для сравнения
  currency?: string // Валюта из последней проверки
  inStock?: boolean // Наличие из последней проверки
  notificationCount?: number // Количество отправленных уведомлений
}
