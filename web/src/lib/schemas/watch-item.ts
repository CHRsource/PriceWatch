import { z } from "zod"

export const watchItemSchema = z.object({
  id: z.string(),
  url: z.string(),
  domain: z.string(),
  productName: z.string(),
  currentPrice: z.number(),
  previousPrice: z.number(),
  currency: z.string(),
  inStock: z.boolean(),
  thresholdMode: z.string(),
  thresholdValue: z.number().optional(),
  thresholdPercent: z.number().optional(),
  status: z.string(),
  checkIntervalMin: z.number(),
  lastCheckedAt: z.string(),
  createdAt: z.string(),
  notificationCount: z.number(),
})

export type WatchItem = z.infer<typeof watchItemSchema>
