# PriceWatch API (версия v1)

Документ описывает интерфейс прикладного программирования сервиса PriceWatch.
Базовый путь: **`/api/v1`**. Все примеры ответов укорочены для наглядности.

> **MVP упрощения:** В текущей версии не реализованы поиск (`/search`), теги (`/tags`, `/watch-items/{id}/tags`), история наличия (`/watch-items/{id}/availability`) и bulk-операции (`/watch-items/bulk`).
> **Поддерживаемые магазины (на старте):** OZON (`ozon.ru`), Wildberries (`wildberries.ru`). Ссылки на другие домены будут отклонены.

## Общие правила

### Аутентификация

- Схема: **JWT** в заголовке `Authorization: Bearer <токен>`.
- Получение/обновление токена — см. блок **Аутентификация**.

### Идемпотентность

- Для всех **изменяющих** запросов (POST/PATCH/DELETE) рекомендуется заголовок:

  - `Idempotency-Key: <уникальный UUID>`
    Повторный запрос с тем же ключом возвращает тот же результат.

### Пагинация, сортировка, фильтры

- Параметры: `limit` (по умолчанию 20, максимум 100), `offset` (смещение).
- `sort=field:asc|desc` (можно несколько через запятую).
- Фильтры зависят от ресурса (см. ниже).

### Лимиты запросов

- При превышении — `429 Too Many Requests`.
- В ответах могут присутствовать заголовки:

  - `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.

### Идентификаторы и время

- Идентификаторы — строковые, стабильные.
- Время в API — **UTC ISO-8601** (`2025-10-04T11:00:00Z`). Отображение на фронте — по часовому поясу пользователя.
- Часовые пояса пользователей — формат **IANA** (например: `Europe/Moscow`, `Asia/Vladivostok`). На фронтенде отображаются в формате МСК±N для удобства российских пользователей.

### Ответ об ошибке (единый формат)

```json
{
  "error": {
    "code": "bad_request",
    "message": "Неверный формат порога",
    "details": { "field": "threshold.value" }
  }
}
```

Коды `code`: `bad_request`, `unauthorized`, `forbidden`, `not_found`, `conflict`, `rate_limited`, `server_error`.

### Заголовки трассировки

- Ответы могут содержать `X-Request-Id` — используйте при обращении в поддержку/логах.

---

## Аутентификация и профиль

### POST `/auth/register`

Регистрация пользователя.

Тело:

```json
{
  "email": "user@example.com",
  "password": "strong_password",
  "timezone": "Europe/Moscow"
}
```

**Примеры значений `timezone` (формат IANA):**

- `Europe/Kaliningrad` — Калининград (UTC+2)
- `Europe/Moscow` — Москва (UTC+3), значение по умолчанию
- `Europe/Samara` — Самара (UTC+4)
- `Asia/Yekaterinburg` — Екатеринбург (UTC+5)
- `Asia/Omsk` — Омск (UTC+6)
- `Asia/Krasnoyarsk` — Красноярск (UTC+7)
- `Asia/Irkutsk` — Иркутск (UTC+8)
- `Asia/Yakutsk` — Якутск (UTC+9)
- `Asia/Vladivostok` — Владивосток (UTC+10)
- `Asia/Magadan` — Магадан (UTC+11)
- `Asia/Kamchatka` — Камчатка (UTC+12)

Ответ `201`:

```json
{ "user_id": "u_123", "email": "user@example.com" }
```

### POST `/auth/login`

```json
{ "email": "user@example.com", "password": "strong_password" }
```

Ответ `200`:

```json
{
  "access_token": "<jwt>",
  "refresh_token": "<jwt>",
  "token_type": "Bearer",
  "expires_in_seconds": 3600
}
```

### POST `/auth/refresh`

```json
{ "refresh_token": "<jwt>" }
```

Ответ `200`: как в `/auth/login`.

### POST `/auth/logout`

Инвалидирует текущий токен доступа.

### POST `/auth/password/reset-request`

```json
{ "email": "user@example.com" }
```

Ответ `204`.

### POST `/auth/password/reset`

```json
{ "email": "user@example.com", "code": "123456", "new_password": "..." }
```

Ответ `204`.

### GET `/me`

Профиль и квоты.
Ответ:

```json
{
  "user_id": "u_123",
  "email": "user@example.com",
  "timezone": "Europe/Moscow",
  "quotas": { "max_watch_items": 50, "max_manual_checks_per_day": 20 }
}
```

### PATCH `/me`

```json
{ "timezone": "Asia/Vladivostok", "name": "Max" }
```

Ответ `200`: обновлённый профиль.

### DELETE `/me`

Полное удаление учётной записи (мягкое удаление). Ответ `204`.

---

## Наблюдения (watch-items)

Ресурс для отслеживания цены или наличия по ссылке.

### Модель `WatchItem` (схема ответа)

```json
{
  "id": "wi_123",
  "url": "https://shop.example/product/123",
  "domain": "shop.example",
  "threshold_mode": "below", // below | change_pct | in_stock
  "threshold_value": 27990, // для режима below
  "threshold_currency": "RUB", // валюта порога (ISO 4217)
  "threshold_percent": 5, // для режима change_pct
  "check_interval_min": 180, // интервал проверки в минутах
  "status": "active", // active | paused | pending | running
  "created_at": "2025-09-30T12:00:00Z",
  "updated_at": "2025-10-01T08:00:00Z",
  "last_checked_at": "2025-10-01T08:00:00Z"
}
```

**Примечание:** В MVP не реализованы поля `tags` и `save_snapshots`. Снимки сохраняются автоматически при каждой проверке.

### GET `/watch-items`

Параметры:

- `limit` — количество записей (по умолчанию 20, максимум 100)
- `offset` — смещение (по умолчанию 0)
- `sort` — сортировка (например, `created_at:desc`)

Ответ `200`:

```json
{
  "items": [
    {
      "id": "wi_123",
      "url": "https://ozon.ru/product/123",
      "domain": "ozon.ru",
      "threshold_mode": "below",
      "threshold_value": 27990,
      "threshold_currency": "RUB",
      "check_interval_min": 180,
      "status": "active",
      "created_at": "2025-09-30T12:00:00Z",
      "updated_at": "2025-10-01T08:00:00Z",
      "last_checked_at": "2025-10-01T08:00:00Z"
    }
  ],
  "total": 37
}
```

### POST `/watch-items`

Создать наблюдение.

Тело:

```json
{
  "url": "https://www.ozon.ru/product/123",
  "domain": "ozon.ru",
  "threshold_mode": "below",
  "threshold_value": 27990,
  "threshold_currency": "RUB",
  "check_interval_min": 180
}
```

**Обязательные поля:**

- `url` — URL товара
- `domain` — домен (должен быть `ozon.ru` или `wildberries.ru`)
- `threshold_mode` — режим порога (`below`, `change_pct`, `in_stock`)

**Опциональные поля:**

- `threshold_value` — пороговая цена (обязательно для режима `below`)
- `threshold_currency` — валюта порога (по умолчанию `RUB`)
- `threshold_percent` — процент изменения (обязательно для режима `change_pct`)
- `check_interval_min` — интервал проверки в минутах (по умолчанию 60, диапазон 5-1440)

**Статусы наблюдения:**

- `active` — активное наблюдение, проверяется автоматически по расписанию
- `paused` — приостановлено пользователем или после срабатывания порога (режимы `below` и `in_stock`)
- `pending` — задача создана и ожидает выполнения (временный статус)
- `running` — задача в процессе выполнения, парсинг страницы (временный статус)

Заголовок: `Idempotency-Key: <uuid>` (опционально)
Ответ `201`: объект `WatchItem`.

### GET `/watch-items/{id}`

Карточка наблюдения.

### PATCH `/watch-items/{id}`

Изменение порогов/частоты/статуса.

```json
{
  "threshold_mode": "change_pct",
  "threshold_percent": 5,
  "check_interval_min": 120,
  "status": "active"
}
```

**Опциональные поля (все):**

- `url` — URL товара
- `domain` — домен
- `threshold_mode` — режим порога
- `threshold_value` — пороговая цена
- `threshold_currency` — валюта порога
- `threshold_percent` — процент изменения
- `check_interval_min` — интервал проверки (5-1440 минут)
- `status` — статус (`active` | `paused` | `pending` | `running`)

Ответ `200`: обновлённый объект.

### DELETE `/watch-items/{id}`

Ответ `200`.

### POST `/watch-items/{id}/check`

Ручной запуск проверки (ставит задание в очередь).

**Поведение:**

- Создает задачу в очереди Redis
- Устанавливает статус `WatchItem` в `pending`
- При начале выполнения worker'ом статус меняется на `running`
- По завершении статус возвращается к `active` (или `paused` если сработал порог)

Ответ `201`:

```json
{
  "queued": true,
  "jobId": "job_123",
  "redisJobId": "rjob_456"
}
```

---

## Real-time обновления (SSE)

### GET `/job-events/stream`

Подписка на события в реальном времени через Server-Sent Events (SSE).

**Параметры:**

- `watchItemId` (опционально) — фильтровать события по конкретному товару

**Заголовки:**

- `Authorization: Bearer <token>` — обязательно

**Типы событий:**

1. **job:status** — изменение статуса задачи

```json
{
  "type": "job:status",
  "jobId": "job_123",
  "watchItemId": "wi_456",
  "status": "running", // pending | running | done | failed
  "result": {
    "price": "1234 ₽",
    "in_stock": true,
    "duration_ms": 3500,
    "screenshot_size": 125000,
    "parsed_at": "2025-10-01T08:00:30Z"
  },
  "error": null
}
```

2. **watchItem:update** — обновление статуса WatchItem

```json
{
  "type": "watchItem:update",
  "watchItemId": "wi_456",
  "status": "active",
  "lastCheckedAt": "2025-10-01T08:00:00Z"
}
```

3. **priceHistory:new** — новая запись в истории цен

```json
{
  "type": "priceHistory:new",
  "watchItemId": "wi_456",
  "price": 1234.00,
  "inStock": true,
  "checkedAt": "2025-10-01T08:00:00Z"
}
```

**Пример использования (JavaScript):**

```javascript
const eventSource = new EventSource('/api/v1/job-events/stream', {
  headers: { 'Authorization': `Bearer ${token}` }
});

eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Event received:', data);
  
  switch(data.type) {
    case 'job:status':
      // Обновить UI статуса задачи
      break;
    case 'priceHistory:new':
      // Добавить новую точку на график
      break;
  }
};

eventSource.onerror = () => {
  console.error('SSE connection lost');
  // Переподключение происходит автоматически
};
```

---

## История цены и «снимки»

### GET `/watch-items/{id}/history`

Параметры: `from`, `to`, `agg=raw|hour|day`.
Ответ:

```json
{
  "item_id": "wi_123",
  "currency": "RUB",
  "points": [
    { "ts": "2025-09-28T10:00:00Z", "price": 31990 },
    { "ts": "2025-09-29T10:00:00Z", "price": 29990 }
  ]
}
```

### GET `/watch-items/{id}/snapshots`

Список сохранённых HTML/PNG:

```json
{
  "snapshots": [
    {
      "snapshot_id": "sn_789",
      "type": "html", // html | png
      "size_bytes": 421337,
      "created_at": "2025-10-01T08:00:00Z"
    }
  ]
}
```

### GET `/watch-items/{id}/snapshots/{snapshotId}`

Выдаёт подписанную ссылку на скачивание из хранилища:

```json
{
  "url": "https://s3.example/...&X-Amz-Expires=300"
}
```

---

## Источники/правила извлечения (домены)

### GET `/sources`

Поддерживаемые домены и их состояние (успешность парсинга, наличие LLM-селекторов).

**На старте поддерживаются только:** `ozon.ru`, `wildberries.ru`.

```json
{
  "domains": [
    {
      "domain": "ozon.ru",
      "has_llm_selectors": true, // селекторы определены LLM
      "success_ratio_24h": 0.97,
      "avg_latency_ms": 1500,
      "status": "ok" // ok | throttled | disabled
    },
    {
      "domain": "wildberries.ru",
      "has_llm_selectors": true,
      "success_ratio_24h": 0.95,
      "avg_latency_ms": 1800,
      "status": "ok"
    }
  ]
}
```

### GET `/sources/{domain}`

Детали правил: действующие селекторы (определенные LLM или вручную), маски цен, пример.

Ответ:

```json
{
  "domain": "shop.example",
  "price_selectors": ["#price", ".product-price"],
  "availability_selectors": [".instock", ".availability"],
  "currency_hints": ["₽", "RUB"],
  "selectors_source": "llm", // llm | manual
  "llm_confidence": 0.95,
  "last_updated": "2025-10-01T10:00:00Z"
}
```

### POST `/extractor/dry-run`

«Сухой прогон» парсера без сохранения. Использует Playwright + LLM для определения селекторов.

**Важно:** работает только для поддерживаемых доменов (`ozon.ru`, `wildberries.ru`).

Тело:

```json
{ "url": "https://ozon.ru/product/123", "save_snapshot": false }
```

Ответ:

```json
{
  "domain": "shop.example",
  "price": { "value": 29990, "currency": "RUB", "raw": "29 990 ₽" },
  "availability": "in_stock",
  "selectors_used": { "price": "#price", "availability": ".instock" },
  "selectors_source": "llm",
  "llm_confidence": 0.95,
  "snapshot_id": null
}
```

---

## Задания и очереди

### GET `/jobs`

Параметры: `status=pending|running|failed|done`, `domain`, `watch_item_id`, `type=check|notify|housekeeping`, `limit/offset`.

Ответ:

```json
{
  "jobs": [
    {
      "id": "job_123",
      "type": "check",
      "status": "done",
      "domain": "shop.example",
      "watch_item_id": "wi_123",
      "attempt": 2,
      "created_at": "2025-10-01T07:59:00Z",
      "started_at": "2025-10-01T08:00:00Z",
      "duration_ms": 1340,
      "result": {
        "price": "1234 ₽",
        "in_stock": true,
        "duration_ms": 3500,
        "screenshot_size": 125000,
        "error": null,
        "parsed_at": "2025-10-01T08:00:30Z"
      }
    }
  ],
  "total": 12
}
```

**Примечание:** Поле `result` содержит структурированные данные парсинга:

- `price` — строка с ценой (например, "1234 ₽")
- `in_stock` — boolean, наличие товара
- `duration_ms` — время выполнения парсинга в миллисекундах
- `screenshot_size` — размер скриншота в байтах
- `error` — сообщение об ошибке (null если успешно)
- `parsed_at` — ISO timestamp времени парсинга

### GET `/jobs/{id}`

Детали задания (включая краткие логи/причину ошибки).

Ответ включает полную информацию о результате парсинга в поле `result`.

**Структура result при успешном парсинге:**

```json
{
  "price": "29990 ₽",
  "in_stock": true,
  "duration_ms": 3500,
  "screenshot_size": 125000,
  "error": null,
  "parsed_at": "2025-10-01T08:00:30Z"
}
```

**Структура result при ошибке:**

```json
{
  "price": null,
  "in_stock": false,
  "duration_ms": 1200,
  "screenshot_size": 0,
  "error": "Timeout error during page load",
  "parsed_at": "2025-10-01T08:00:30Z"
}
```

(Админ) **POST** `/jobs/{id}/retry` — повторить.
(Админ) **POST** `/jobs/retry-failed?domain=...` — массово повторить.

---

## Уведомления и каналы

### GET `/notifications`

Фильтры: `status=sent|failed`, `channel=email|telegram`, `watch_item_id`.
Ответ:

```json
{
  "notifications": [
    {
      "id": "n_456",
      "watch_item_id": "wi_123",
      "channel": "telegram",
      "status": "sent",
      "subject": "Цена ниже 27 990 ₽",
      "created_at": "2025-10-01T08:01:00Z"
    }
  ],
  "total": 3
}
```

### GET `/notifications/prefs`

Настройки пользователя:

```json
{
  "channels": { "email": true, "telegram": true },
  "quiet_hours": { "from": "22:00", "to": "08:00" },
  "anti_jitter": { "min_change_percent": 3, "min_interval_hours": 6 }
}
```

### PATCH `/notifications/prefs`

Изменить настройки (любой из полей).

### POST `/notifications/test`

Отправить тестовое уведомление по включённым каналам. Ответ `202`.

### E-mail подтверждение

- `POST /notifications/email/verify` → отправка кода.
- `POST /notifications/email/confirm` → подтверждение кода.

### Телеграм интеграция

- `POST /integrations/telegram/link` → получить ссылку для привязки бота (возвращает токен и инструкцию).
- `POST /integrations/telegram/webhook` — входящий вебхук бота (публичный, без JWT; проверка подписи на стороне сервера).

---

## Системное состояние и наблюдаемость

### GET `/health`

Простейшая проверка «жив ли процесс». Ответ `200`.

### GET `/health/ready`

Проверка готовности (доступность БД/брокера). Ответ `200` или `503`.

### GET `/health/metrics`

Метрики для Prometheus (текстовый формат).

---

## Администрирование (роль: admin)

### GET `/admin/domains`

Сводка по доменам: частота ошибок, среднее время ответа, доля капч, текущий режим.

```json
{
  "domains": [
    {
      "domain": "shop.example",
      "status": "ok", // ok | throttled | disabled
      "error_rate_1h": 0.08,
      "avg_latency_ms": 1700,
      "last_error": "HTTP 403",
      "backoff_level": 1
    }
  ]
}
```

### POST `/admin/domains/{domain}/disable`

Временная блокировка домена (пауза постановки задач). Ответ `200`.

### GET `/admin/queues`

Состояние очередей/воркеров:

```json
{
  "queues": [
    { "name": "queue.check", "ready": 12, "in_progress": 3, "failed_1h": 4 }
  ]
}
```

### POST `/admin/sources/{domain}`

Обновить правила извлечения (селекторы вручную, валютные маски). Обычно селекторы определяются LLM автоматически.

```json
{
  "price_selectors": ["#price", ".product-price"],
  "availability_selectors": [".instock", ".availability"],
  "currency_hints": ["₽", "RUB"],
  "selectors_source": "manual"
}
```

Ответ `201`: актуальная конфигурация.

### GET `/admin/audit`

Журнал действий администраторов/системных обновлений.

---

## Вспомогательные схемы

### Схема порога

#### Режим 1: Цена ниже порога (`below`)

```json
{
  "threshold_mode": "below",
  "threshold_value": 27990,
  "threshold_currency": "RUB"
}
```

**Логика работы:**

- Уведомление отправляется, когда `current_price < threshold.value`
- После уведомления наблюдение **автоматически останавливается** (`status = "paused"`)
- Одноразовое уведомление — идеально для целевой цены

**Пример:**

```
Порог: 27990₽

10:00 - Цена 30000₽ (ждем...)
13:00 - Цена 27500₽ → УВЕДОМЛЕНИЕ ✅ + ОСТАНОВКА
16:00 - Цена 27000₽ → НЕТ (наблюдение остановлено)

Пользователь может вручную активировать заново, если нужно продолжить отслеживание.
```

#### Режим 2: Относительное изменение (`change_pct`)

```json
{
  "threshold_mode": "change_pct",
  "threshold_percent": 10
}
```

**Логика работы:**

- Уведомление при снижении цены на X% **относительно последней базовой цены**
- База автоматически обновляется после каждого уведомления
- Наблюдение продолжается бесконечно, отслеживая каждое падение на X%

**Пример:**

```
Процент: 10%

Создание: 1000₽ (база)
День 1: 900₽ (-10% от 1000₽) → УВЕДОМЛЕНИЕ ✅, новая база = 900₽
День 2: 850₽ (-5.5% от 900₽) → НЕТ (не достигли 10%)
День 3: 810₽ (-10% от 900₽) → УВЕДОМЛЕНИЕ ✅, новая база = 810₽
День 4: 729₽ (-10% от 810₽) → УВЕДОМЛЕНИЕ ✅, новая база = 729₽
```

**Применение:** Отслеживание постепенного снижения цены на дорогие товары.

#### Режим 3: Появление в наличии (`in_stock`)

```json
{
  "threshold_mode": "in_stock"
}
```

**Логика работы:**

- Одноразовое уведомление при появлении товара в наличии
- После уведомления наблюдение **автоматически останавливается** (`status = "paused"`)

**Применение:** Отслеживание возвращения популярных товаров в продажу.

---

### Параметры проверки

#### `check_interval_min` (Интервал проверки)

- **Назначение:** Как часто система парсит страницу товара

- **Диапазон:** 5-1440 минут (от 5 минут до 24 часов)
- **Значение по умолчанию:** 60 минут
- **Рекомендации:**
  - 5-60 минут — для быстро меняющихся цен (распродажи, акции)
  - 180 минут (3 часа) — стандартный интервал
  - 360-720 минут (6-12 часов) — для медленных изменений

**Пример:**

```
check_interval_min: 60 (проверяем каждый час)

10:00 → Проверка, цена = 1000₽
11:00 → Проверка, цена = 980₽
12:00 → Проверка, цена = 900₽ → УВЕДОМЛЕНИЕ ✅ (порог достигнут)
```

---

### Сценарии использования

#### Сценарий 1: Целевая цена на товар

**Задача:** Купить смартфон, когда цена упадет до 27 990₽  
**Режим:** `below`

```json
{
  "url": "https://ozon.ru/product/123",
  "domain": "ozon.ru",
  "threshold_mode": "below",
  "threshold_value": 27990,
  "threshold_currency": "RUB",
  "check_interval_min": 180
}
```

**Результат:** Система отслеживает цену каждые 3 часа. Как только цена опустится ниже 27 990₽, вы получите уведомление, и наблюдение автоматически остановится.

---

#### Сценарий 2: Отслеживание постепенных скидок

**Задача:** Следить за последовательными снижениями цены на ноутбук на 5%  
**Режим:** `change_pct`

```json
{
  "url": "https://ozon.ru/product/456",
  "domain": "ozon.ru",
  "threshold_mode": "change_pct",
  "threshold_percent": 5,
  "check_interval_min": 360
}
```

**Результат:**

- Создание: цена 100 000₽ (база)
- Через неделю: 95 000₽ → уведомление ✅, новая база = 95 000₽
- Через 2 недели: 90 250₽ → уведомление ✅, новая база = 90 250₽
- И так далее...

---

#### Сценарий 3: Ожидание возвращения в продажу

**Задача:** Узнать, когда популярный товар появится в наличии  
**Режим:** `in_stock`

```json
{
  "url": "https://wildberries.ru/product/999",
  "domain": "wildberries.ru",
  "threshold_mode": "in_stock",
  "check_interval_min": 60
}
```

**Результат:** Система проверяет каждый час. Как только товар появится в наличии, вы получите уведомление, и наблюдение остановится.

---

### Алгоритм работы системы

#### 1. При создании `WatchItem`

```pseudocode
1. Парсим URL и получаем текущую цену
2. Если режим = change_pct:
   - Устанавливаем reference_price = текущая цена
   - Устанавливаем reference_price_updated_at = NOW()
3. Сохраняем watch_item в БД со статусом "active"
4. Добавляем запись в price_history
```

#### 2. Регулярная проверка (worker)

Worker периодически выбирает активные `watch_items`, у которых:

```sql
(last_checked_at IS NULL OR last_checked_at + check_interval_min < NOW())
AND status = 'active'
```

Для каждого найденного item:

```pseudocode
1. Парсим страницу и получаем current_price
2. Сохраняем в price_history (снимки сохраняются автоматически)
3. Обновляем watch_item.last_checked_at = NOW()

4. Проверяем условие срабатывания по threshold_mode:

   IF mode = "below":
     trigger = (current_price < threshold.value)

   IF mode = "change_pct":
     IF reference_price IS NULL:
       reference_price = current_price
       trigger = false
     ELSE:
       percent_change = ((reference_price - current_price) / reference_price) * 100
       trigger = (percent_change >= threshold.percent)

   IF mode = "in_stock":
     trigger = (in_stock = true AND previous_in_stock = false)

5. Принимаем решение:
   IF trigger:
     - Создаем notification с status = "pending"
     - Добавляем в очередь на отправку

     IF mode IN ("below", "in_stock"):
       - Устанавливаем status = "paused" (одноразовое уведомление)

     IF mode = "change_pct":
       - Обновляем reference_price = current_price
       - Обновляем reference_price_updated_at = NOW()
       - Оставляем status = "active" (продолжаем отслеживание)
```

#### 3. Отправка уведомлений (notification worker)

```pseudocode
1. Выбираем notifications со status = "pending"
2. Для каждого:
   - Формируем сообщение на основе данных из watch_item и price_history
   - Отправляем через email/telegram
   - Обновляем status = "sent" и sent_at = NOW()
   - При ошибке: status = "failed", error_text = <текст ошибки>
```

#### 4. Ручная проверка (POST `/watch-items/{id}/check`)

```pseudocode
1. Добавляем задачу в очередь с приоритетом
2. Выполняем те же шаги, что и в "Регулярной проверке"
3. Возвращаем 202 Accepted
```

---

### Формат события «уведомление»

```json
{
  "id": "n_456",
  "watch_item_id": "wi_123",
  "channel": "email",
  "status": "sent",
  "payload": {
    "title": "Xiaomi 13T",
    "url": "https://shop.example/...",
    "old_price": { "value": 31990, "currency": "RUB" },
    "new_price": { "value": 27990, "currency": "RUB" },
    "availability": "in_stock"
  },
  "created_at": "2025-10-01T08:01:00Z"
}
```

---

## Примеры запросов (кратко)

### Создать наблюдение

```bash
curl -X POST https://host/api/v1/watch-items \
 -H "Authorization: Bearer $TOKEN" \
 -H "Content-Type: application/json" \
 -H "Idempotency-Key: $(uuidgen)" \
 -d '{
  "url":"https://ozon.ru/product/123",
  "domain":"ozon.ru",
  "threshold_mode":"below",
  "threshold_value":27990,
  "threshold_currency":"RUB",
  "check_interval_min":180
 }'
```

### История с дневной агрегацией

```bash
curl "https://host/api/v1/watch-items/wi_123/history?agg=day&from=2025-09-01&to=2025-10-01" \
 -H "Authorization: Bearer $TOKEN"
```

### Сухой прогон парсера

```bash
curl -X POST https://host/api/v1/extractor/dry-run \
 -H "Authorization: Bearer $TOKEN" \
 -H "Content-Type: application/json" \
 -d '{"url":"https://shop.example/product/123","save_snapshot":false}'
```
