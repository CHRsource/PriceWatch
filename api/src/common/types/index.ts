import { ThresholdMode } from "../enums";

/**
 * Порог для уведомлений
 */
export interface Threshold {
  mode: ThresholdMode;
  value?: number; // для режима below
  currency?: string; // для режима below
  percent?: number; // для режима change_pct
}

/**
 * Цена товара
 */
export interface Price {
  value: number;
  currency: string;
  raw?: string; // оригинальный текст
}

/**
 * Квоты пользователя
 */
export interface UserQuotas {
  max_watch_items: number;
  max_manual_checks_per_day: number;
}

/**
 * Селекторы для парсинга
 */
export interface Selectors {
  price?: string[];
  availability?: string[];
}

/**
 * Конфигурация извлечения данных
 */
export interface ExtractionConfig {
  price_selectors: string[];
  availability_selectors?: string[];
  currency_hint?: string;
  selectors_source: "manual" | "llm";
  llm_confidence?: number;
  llm_model_version?: string;
}

/**
 * Результат парсинга (dry-run)
 */
export interface ParseResult {
  domain: string;
  price?: Price;
  availability?: string;
  selectors_used: Selectors;
  selectors_source: "manual" | "llm";
  llm_confidence?: number;
  snapshot_id?: string;
}

/**
 * Пагинация
 */
export interface Pagination {
  limit: number;
  offset: number;
  total: number;
}

/**
 * Параметры пагинации
 */
export interface PaginationParams {
  limit?: number;
  offset?: number;
  sort?: string;
}

/**
 * Пагинированный ответ
 */
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
}

/**
 * Точка истории цен
 */
export interface PricePoint {
  ts: string; // ISO timestamp
  price: number;
}

/**
 * История цен
 */
export interface PriceHistory {
  item_id: string;
  currency: string;
  points: PricePoint[];
}

/**
 * Снимок страницы
 */
export interface Snapshot {
  snapshot_id: string;
  type: "html" | "png";
  size_bytes: number;
  created_at: string;
}

/**
 * Настройки уведомлений
 */
export interface NotificationPreferences {
  channels: {
    email: boolean;
    telegram: boolean;
  };
  quiet_hours?: {
    from: string; // HH:mm
    to: string; // HH:mm
  };
  anti_jitter?: {
    min_change_percent: number;
    min_interval_hours: number;
  };
}
