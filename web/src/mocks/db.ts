// In-memory база данных для моков
import { v4 as uuidv4 } from "uuid"

export interface User {
  id: string
  email: string
  password: string
  timezone: string
  name?: string
}

export type Threshold =
  | {
      mode: "below"
      value: number
      currency: string
    }
  | {
      mode: "change_pct"
      percent: number
    }
  | {
      mode: "in_stock"
    }

export interface WatchItem {
  id: string
  url: string
  domain: string
  type: "price" | "availability"
  threshold: Threshold
  check_every_minutes: number
  save_snapshots: boolean
  status: "active" | "paused"
  created_at: string
  updated_at: string
  last_checked_at: string | null
}

export interface Notification {
  id: string
  watch_item_id: string
  channel: "email" | "telegram"
  status: "sent" | "failed"
  subject: string
  created_at: string
}

export interface PricePoint {
  id: string
  watch_item_id: string
  price: number
  currency: string
  in_stock: boolean
  checked_at: string
  product_name?: string
  error_message?: string
  snapshot_path?: string
}

export interface Snapshot {
  snapshot_id: string
  type: "html" | "png"
  size_bytes: number
  created_at: string
}

export interface ResetCode {
  email: string
  code: string
  expiresAt: number
}

class MockDatabase {
  users: User[] = []
  watchItems: WatchItem[] = []
  notifications: Notification[] = []
  priceHistory: Map<string, PricePoint[]> = new Map()
  snapshots: Map<string, Snapshot[]> = new Map()
  resetCodes: ResetCode[] = []

  constructor() {
    this.seedData()
  }

  private seedData(): void {
    // Создаем тестового пользователя с паролем 'password123'
    this.createUser("user@example.com", "password123", "Europe/Moscow", "Иван Иванов")

    // Создаем несколько watch items
    const item1 = this.createWatchItem({
      url: "https://www.ozon.ru/product/xiaomi-13t-256gb-12gb-ram-543210/",
      type: "price",
      threshold: { mode: "below", value: 27990, currency: "RUB" },
      check_every_minutes: 180,
      save_snapshots: true,
    })

    const item2 = this.createWatchItem({
      url: "https://www.wildberries.ru/catalog/123456/detail.aspx",
      type: "availability",
      threshold: { mode: "in_stock" },
      check_every_minutes: 60,
      save_snapshots: false,
    })

    // Генерируем историю цен
    this.generatePriceHistory(item1.id, 31990, 27990, 30)
    this.generatePriceHistory(item2.id, 15990, 14990, 20)

    // Добавляем уведомления
    this.notifications.push({
      id: uuidv4(),
      watch_item_id: item1.id,
      channel: "telegram",
      status: "sent",
      subject: "Цена ниже 27 990 ₽",
      created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    })
  }

  createUser(email: string, password: string, timezone: string, name?: string): User {
    const user: User = {
      id: uuidv4(),
      email,
      password,
      timezone,
      name,
    }
    this.users.push(user)
    return user
  }

  createToken(userId: string): string {
    return `mock_token_${userId}_${Date.now()}`
  }

  createWatchItem(data: {
    url: string
    type: "price" | "availability"
    threshold: Threshold
    check_every_minutes: number
    save_snapshots: boolean
  }): WatchItem {
    const domain = new URL(data.url).hostname.replace("www.", "")

    const now = new Date().toISOString()
    const item: WatchItem = {
      id: uuidv4(),
      url: data.url,
      domain,
      type: data.type,
      threshold: data.threshold,
      check_every_minutes: data.check_every_minutes,
      save_snapshots: data.save_snapshots,
      status: "active",
      created_at: now,
      updated_at: now,
      last_checked_at: new Date(Date.now() - 3600000).toISOString(),
    }

    this.watchItems.push(item)
    return item
  }

  generatePriceHistory(itemId: string, startPrice: number, endPrice: number, days: number): void {
    const points: PricePoint[] = []
    const priceStep = (endPrice - startPrice) / days
    const item = this.watchItems.find((i) => i.id === itemId)

    for (let i = days; i >= 0; i -= 1) {
      const date = new Date()
      date.setDate(date.getDate() - i)

      // Добавляем немного случайности
      const randomVariation = (Math.random() - 0.5) * 1000
      const price = Math.round(startPrice + priceStep * (days - i) + randomVariation)

      points.push({
        id: String(points.length + 1),
        watch_item_id: itemId,
        price,
        currency: "RUB",
        in_stock: Math.random() > 0.1, // 90% вероятность, что в наличии
        checked_at: date.toISOString(),
        product_name: item?.url.includes("ozon") ? "iPhone 15 Pro 256GB" : "Samsung Galaxy S24",
      })
    }

    this.priceHistory.set(itemId, points)
  }

  getPriceHistory(itemId: string, agg: "raw" | "hour" | "day" = "raw"): PricePoint[] {
    const history = this.priceHistory.get(itemId) ?? []

    if (agg === "day") {
      // Агрегируем по дням (берем последнюю точку каждого дня)
      const byDay = new Map<string, PricePoint>()
      history.forEach((point) => {
        const day = point.checked_at.split("T")[0]
        byDay.set(day, point)
      })
      return Array.from(byDay.values())
    }

    return history
  }

  getSnapshots(itemId: string): Snapshot[] {
    if (!this.snapshots.has(itemId)) {
      // Генерируем фейковые снимки
      this.snapshots.set(itemId, [
        {
          snapshot_id: uuidv4(),
          type: "html",
          size_bytes: 421337,
          created_at: new Date(Date.now() - 86400000).toISOString(),
        },
        {
          snapshot_id: uuidv4(),
          type: "png",
          size_bytes: 128456,
          created_at: new Date(Date.now() - 86400000).toISOString(),
        },
      ])
    }

    return this.snapshots.get(itemId) ?? []
  }

  createResetCode(email: string): string {
    // Генерируем 6-значный код
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = Date.now() + 15 * 60 * 1000 // 15 минут

    // Удаляем старые коды для этого email
    this.resetCodes = this.resetCodes.filter((rc) => rc.email !== email)

    this.resetCodes.push({ email, code, expiresAt })
    console.log(`🔑 Reset code for ${email}: ${code}`)
    return code
  }

  verifyResetCode(email: string, code: string): boolean {
    const resetCode = this.resetCodes.find((rc) => rc.email === email && rc.code === code)

    if (!resetCode) {
      return false
    }

    if (Date.now() > resetCode.expiresAt) {
      // Код истек
      this.resetCodes = this.resetCodes.filter((rc) => rc.email !== email)
      return false
    }

    return true
  }

  resetPassword(email: string, newPassword: string): boolean {
    const user = this.users.find((u) => u.email === email)
    if (!user) {
      return false
    }

    user.password = newPassword
    // Удаляем использованный код
    this.resetCodes = this.resetCodes.filter((rc) => rc.email !== email)
    return true
  }
}

export const db = new MockDatabase()
