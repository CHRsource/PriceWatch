import { z } from "zod"

// Схема порога согласно API спецификации (api.md)
export const thresholdSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("below"),
    value: z.number(),
    currency: z.string(),
  }),
  z.object({
    mode: z.literal("change_pct"),
    percent: z.number(),
  }),
  z.object({
    mode: z.literal("in_stock"),
  }),
])

export type Threshold = z.infer<typeof thresholdSchema>

// Основная схема WatchItem согласно API спецификации (api.md)
export const watchItemSchema = z.object({
  id: z.string(),
  url: z.string(),
  domain: z.string(),
  type: z.enum(["price", "availability"]),
  threshold: thresholdSchema,
  check_every_minutes: z.number(),
  save_snapshots: z.boolean(),
  status: z.enum(["active", "paused"]),
  tags: z.array(z.string()).optional(), // В MVP не используется
  created_at: z.string(),
  updated_at: z.string(),
  last_checked_at: z.string().nullable(),
})

export type WatchItem = z.infer<typeof watchItemSchema>

// DTO для отображения в таблице (расширенная информация)
// Это данные которые приходят с сервера для удобства отображения
export interface WatchItemDisplay extends WatchItem {
  productName?: string // Извлечено из metadata
  currentPrice?: number // Последняя цена из history
  previousPrice?: number // Предыдущая цена для сравнения
  currency?: string // Валюта из последней проверки
  inStock?: boolean // Наличие из последней проверки
  notificationCount?: number // Количество отправленных уведомлений
}
