/**
 * Статус наблюдения за товаром
 */
export enum WatchItemStatus {
  ACTIVE = "active",
  PAUSED = "paused",
  PENDING = "pending",
  RUNNING = "running",
}

/**
 * Тип наблюдения
 */
export enum WatchItemType {
  PRICE = "price",
  AVAILABILITY = "availability",
}

/**
 * Режим порога
 */
export enum ThresholdMode {
  BELOW = "below", // Уведомить когда цена ниже порога
  CHANGE_PCT = "change_pct", // Уведомить при изменении на X%
  IN_STOCK = "in_stock", // Уведомить когда появится в наличии
}

/**
 * Статус наличия товара
 */
export enum AvailabilityStatus {
  IN_STOCK = "in_stock",
  OUT_OF_STOCK = "out_of_stock",
  PREORDER = "preorder",
  UNKNOWN = "unknown",
}

/**
 * Канал уведомлений
 */
export enum NotificationChannel {
  EMAIL = "email",
  TELEGRAM = "telegram",
}

/**
 * Статус уведомления
 */
export enum NotificationStatus {
  PENDING = "pending",
  SENT = "sent",
  FAILED = "failed",
}

/**
 * Тип задания
 */
export enum JobType {
  CHECK = "check",
  NOTIFY = "notify",
  HOUSEKEEPING = "housekeeping",
}

/**
 * Статус задания
 */
export enum JobStatus {
  PENDING = "pending",
  RUNNING = "running",
  DONE = "done",
  FAILED = "failed",
}

/**
 * Источник селекторов
 */
export enum SelectorsSource {
  MANUAL = "manual",
  LLM = "llm",
}

/**
 * Статус домена
 */
export enum DomainStatus {
  OK = "ok",
  THROTTLED = "throttled",
  DISABLED = "disabled",
}

/**
 * Коды ошибок API
 */
export enum ErrorCode {
  BAD_REQUEST = "bad_request",
  UNAUTHORIZED = "unauthorized",
  FORBIDDEN = "forbidden",
  NOT_FOUND = "not_found",
  CONFLICT = "conflict",
  RATE_LIMITED = "rate_limited",
  SERVER_ERROR = "server_error",
}
