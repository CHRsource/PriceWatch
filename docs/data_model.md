# Модель данных PriceWatch

Документ описывает сущности, связи, ограничения целостности и индексы для MVP версии.
База данных — **PostgreSQL**. Время — **UTC**. Денежные значения — `NUMERIC(12,2)`.

> **Примечание:** Это упрощенная модель для MVP. Расширенная модель с аудитом, аналитикой и сложной нормализацией валют описана в [improvements.md](improvements.md#модель-данных).

## 1) Принципы моделирования

- **Простота**: минимум таблиц для реализации основного функционала
- **Историчность**: изменения не перетираются; история хранится во временных рядах
- **Идемпотентность**: используем Redis для хранения idempotency keys
- **Расширяемость**: схема позволяет добавить функции без миграций

## 2) Схема связей (ER-диаграмма)

```mermaid
erDiagram
    users ||--o{ watch_items : owns
    watch_items ||--o{ price_history : records
    watch_items ||--o{ notifications : triggers
    watch_items }o--|| source_rules : uses

    users {
        uuid id PK
        string email UK
        string password_hash
        string timezone "IANA format"
        string telegram_chat_id
        timestamp created_at
    }

    watch_items {
        uuid id PK
        uuid user_id FK
        string url
        string domain
        enum threshold_mode
        decimal threshold_value
        string threshold_currency
        decimal threshold_percent
        int check_interval_min
        enum status "active | paused | pending | running"
        decimal reference_price
        timestamp reference_price_updated_at
        timestamp created_at
        timestamp updated_at
        timestamp last_checked_at
    }

    price_history {
        bigserial id PK
        uuid watch_item_id FK
        decimal price
        string currency
        boolean in_stock
        string snapshot_path
        text error_message
        timestamp checked_at
    }

    notifications {
        uuid id PK
        uuid watch_item_id FK
        enum channel
        enum status
        text message
        timestamp created_at
        timestamp sent_at
    }

    source_rules {
        string domain PK
        jsonb price_selectors
        jsonb availability_selectors
        string currency_hint
        boolean enabled
        timestamp updated_at
    }
```

## 3) Сущности и поля (MVP)

### 3.1 Пользователь (`users`)

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    timezone VARCHAR(100) DEFAULT 'Europe/Moscow',  -- Формат IANA (например, Europe/Moscow, Asia/Vladivostok)
    telegram_chat_id VARCHAR(100),  -- Опционально для Telegram уведомлений
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
```

**Поля:**

- `id` — первичный ключ
- `email` — уникальный, для входа и email-уведомлений
- `password_hash` — bcrypt hash пароля
- `timezone` — часовой пояс пользователя в формате IANA (например: `Europe/Moscow`, `Asia/Vladivostok`). Используется для отображения времени на фронтенде и настройки тихих часов. На фронтенде отображается в формате МСК±N для удобства пользователей.
- `telegram_chat_id` — опционально, для Telegram уведомлений
- `created_at`, `updated_at` — временные метки

**Примеры значений timezone (IANA):**

- `Europe/Kaliningrad` — Калининград (UTC+2), отображается как МСК-1
- `Europe/Moscow` — Москва (UTC+3), значение по умолчанию, отображается как МСК
- `Europe/Samara` — Самара (UTC+4), отображается как МСК+1
- `Asia/Yekaterinburg` — Екатеринбург (UTC+5), отображается как МСК+2
- `Asia/Omsk` — Омск (UTC+6), отображается как МСК+3
- `Asia/Krasnoyarsk` — Красноярск (UTC+7), отображается как МСК+4
- `Asia/Irkutsk` — Иркутск (UTC+8), отображается как МСК+5
- `Asia/Yakutsk` — Якутск (UTC+9), отображается как МСК+6
- `Asia/Vladivostok` — Владивосток (UTC+10), отображается как МСК+7
- `Asia/Magadan` — Магадан (UTC+11), отображается как МСК+8
- `Asia/Kamchatka` — Камчатка (UTC+12), отображается как МСК+9

---

### 3.2 Наблюдение (`watch_items`)

```sql
CREATE TABLE watch_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    domain VARCHAR(255) NOT NULL,  -- Извлекается из URL

    -- Настройки порога
    threshold_mode VARCHAR(20) NOT NULL,  -- 'below' | 'change_pct' | 'in_stock'
    threshold_value NUMERIC(12,2),  -- Для режима 'below' (фиксированный порог)
    threshold_currency CHAR(3),     -- 'RUB', 'USD', 'EUR'
    threshold_percent NUMERIC(5,2), -- Для режима 'change_pct' (относительное изменение)

    -- Настройки проверки
    check_interval_min INTEGER DEFAULT 60,  -- Интервал проверки в минутах
    status VARCHAR(20) DEFAULT 'active',    -- 'active' | 'paused' | 'pending' | 'running'

    -- Базовая цена для отслеживания изменений (для режима change_pct)
    reference_price NUMERIC(12,2),          -- Цена, от которой считаем изменения
    reference_price_updated_at TIMESTAMP,   -- Когда была обновлена базовая цена

    -- Временные метки
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    last_checked_at TIMESTAMP,

    -- Ограничение: соответствующее поле должно быть заполнено для каждого режима
    CONSTRAINT check_threshold CHECK (
        (threshold_mode = 'below' AND threshold_value IS NOT NULL) OR
        (threshold_mode = 'change_pct' AND threshold_percent IS NOT NULL) OR
        (threshold_mode = 'in_stock')
    )
);

CREATE INDEX idx_watch_items_user ON watch_items(user_id, status);
CREATE INDEX idx_watch_items_domain ON watch_items(domain);
CREATE INDEX idx_watch_items_next_check ON watch_items(last_checked_at)
    WHERE status = 'active';
```

**Поля:**

- `threshold_mode` — режим порога:
  - `below` — уведомить если цена ниже порога (`threshold_value`), затем остановить наблюдение
  - `change_pct` — уведомить при снижении на X% от последней базы (`threshold_percent`), обновить базу
  - `in_stock` — уведомить когда появится в наличии, затем остановить наблюдение
- `check_interval_min` — как часто парсить страницу (по умолчанию 60 минут)
- `reference_price` — базовая цена для расчета изменений (автоматически обновляется после каждого уведомления)
- `reference_price_updated_at` — когда была обновлена базовая цена
- `status` — статус наблюдения:
  - `active` — активное, проверяется по расписанию
  - `paused` — приостановлено пользователем или после срабатывания порога
  - `pending` — задача создана и ожидает выполнения
  - `running` — задача в процессе выполнения (парсинг страницы)

---

### 3.3 История цен (`price_history`)

```sql
CREATE TABLE price_history (
    id BIGSERIAL PRIMARY KEY,
    watch_item_id UUID NOT NULL REFERENCES watch_items(id) ON DELETE CASCADE,

    -- Данные о цене
    price NUMERIC(12,2),
    currency CHAR(3),
    in_stock BOOLEAN DEFAULT TRUE,

    -- Snapshot
    snapshot_path VARCHAR(500),  -- Путь к HTML файлу (локальная ФС)

    -- Ошибки парсинга
    error_message TEXT,  -- Сообщение об ошибке при неудачном парсинге

    -- Временная метка
    checked_at TIMESTAMP DEFAULT NOW(),

    -- Для дедупликации
    UNIQUE (watch_item_id, checked_at)
);

CREATE INDEX idx_price_history_watch_item ON price_history(watch_item_id, checked_at DESC);
CREATE INDEX idx_price_history_recent ON price_history(checked_at DESC)
    WHERE checked_at > NOW() - INTERVAL '30 days';
```

**Поля:**

- `price` — цена на момент проверки
- `currency` — валюта (RUB, USD, EUR и т.д.)
- `in_stock` — доступность товара
- `snapshot_path` — путь к сохраненному HTML (например, `/data/snapshots/{watch_item_id}/{timestamp}.html`)
- `error_message` — сообщение об ошибке при неудачном парсинге (например, "Timeout error", "Page not found")
- Уникальный индекс по `(watch_item_id, checked_at)` предотвращает дубликаты

---

### 3.4 Уведомления (`notifications`)

```sql
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    watch_item_id UUID NOT NULL REFERENCES watch_items(id) ON DELETE CASCADE,

    -- Канал и статус
    channel VARCHAR(20) NOT NULL,  -- 'email' | 'telegram'
    status VARCHAR(20) DEFAULT 'pending',  -- 'pending' | 'sent' | 'failed'

    -- Содержимое
    subject VARCHAR(255),
    message TEXT NOT NULL,

    -- Данные о цене на момент уведомления
    price_at_notification NUMERIC(12,2),  -- Цена, которая вызвала уведомление
    previous_price NUMERIC(12,2),         -- Предыдущая цена (для сравнения)

    -- Метаданные
    error_text TEXT,  -- Текст ошибки при неудаче
    created_at TIMESTAMP DEFAULT NOW(),
    sent_at TIMESTAMP
);

CREATE INDEX idx_notifications_watch_item ON notifications(watch_item_id, created_at DESC);
CREATE INDEX idx_notifications_status ON notifications(status, created_at)
    WHERE status = 'pending';
```

---

### 3.5 Правила парсинга (`source_rules`)

```sql
CREATE TABLE source_rules (
    domain VARCHAR(255) PRIMARY KEY,

    -- Селекторы для парсинга
    price_selectors JSONB NOT NULL,  -- ["span.price", ".product-price"]
    availability_selectors JSONB,    -- [".in-stock", ".availability"]
    currency_hint VARCHAR(10),        -- "RUB", "₽"

    -- Метаданные LLM (для автоопределения селекторов)
    selectors_source VARCHAR(20) DEFAULT 'manual',  -- 'manual' | 'llm'
    llm_confidence NUMERIC(3,2),     -- 0.0-1.0
    llm_model_version VARCHAR(50),   -- 'gpt-5-mini'

    -- Настройки
    enabled BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_source_rules_enabled ON source_rules(enabled);
```

**Примеры записей для поддерживаемых магазинов (на старте):**

```json
// OZON
{
  "domain": "ozon.ru",
  "price_selectors": ["span[data-test-id='price']", ".product-price"],
  "availability_selectors": [".availability-text"],
  "currency_hint": "₽",
  "selectors_source": "llm",
  "llm_confidence": 0.95,
  "llm_model_version": "gpt-5-mini",
  "enabled": true
}

// Wildberries
{
  "domain": "wildberries.ru",
  "price_selectors": [".price-block__final-price", "ins.price"],
  "availability_selectors": [".order__button"],
  "currency_hint": "₽",
  "selectors_source": "llm",
  "llm_confidence": 0.93,
  "llm_model_version": "gpt-5-mini",
  "enabled": true
}
```

> **Примечание:** На старте поддерживаются только **OZON** и **Wildberries**. Другие домены будут отклонены при создании наблюдения.

---

## 4) Примеры SQL запросов

### Получить активные наблюдения пользователя

```sql
SELECT
    w.id,
    w.url,
    w.domain,
    w.threshold_mode,
    w.threshold_value,
    w.last_checked_at,
    (SELECT price FROM price_history
     WHERE watch_item_id = w.id
     ORDER BY checked_at DESC LIMIT 1) AS current_price
FROM watch_items w
WHERE w.user_id = 'USER_UUID_HERE'
  AND w.status = 'active'
ORDER BY w.created_at DESC;
```

### История цен за последние 30 дней

```sql
SELECT
    checked_at,
    price,
    currency,
    in_stock
FROM price_history
WHERE watch_item_id = 'WATCH_ITEM_UUID_HERE'
  AND checked_at > NOW() - INTERVAL '30 days'
ORDER BY checked_at ASC;
```

### Найти товары, требующие проверки

```sql
SELECT
    id,
    url,
    domain,
    last_checked_at,
    check_interval_min
FROM watch_items
WHERE status = 'active'
  AND (
    last_checked_at IS NULL
    OR last_checked_at < NOW() - (check_interval_min || ' minutes')::INTERVAL
  )
ORDER BY last_checked_at NULLS FIRST
LIMIT 100;
```

### Статистика по доменам (без отдельной таблицы)

```sql
SELECT
    w.domain,
    COUNT(*) AS total_watches,
    COUNT(*) FILTER (WHERE w.status = 'active') AS active_watches,
    AVG(check_interval_min) AS avg_check_interval,
    MAX(w.last_checked_at) AS last_check
FROM watch_items w
GROUP BY w.domain
ORDER BY total_watches DESC;
```

### Отправка отложенных уведомлений

```sql
SELECT
    n.id,
    n.watch_item_id,
    n.channel,
    n.message,
    u.email,
    u.telegram_chat_id
FROM notifications n
JOIN watch_items w ON n.watch_item_id = w.id
JOIN users u ON w.user_id = u.id
WHERE n.status = 'pending'
  AND n.created_at > NOW() - INTERVAL '1 hour'  -- Не старше часа
ORDER BY n.created_at ASC
LIMIT 100;
```

---

## 5) Redis структуры

### Job Queue (очередь задач)

```
LIST: job_queue
ITEMS: [rjob_123, rjob_124, ...]
DESCRIPTION: Очередь ID задач для обработки worker'ами
```

### Job Data (данные задачи)

```
KEY: job:{redisJobId}
TYPE: Hash
FIELDS:
  - payload: JSON с параметрами задачи (url, domain, localJobId, etc.)
  - status: "pending" | "running" | "done" | "failed"
  - created_at: ISO timestamp создания
  - started_at: ISO timestamp начала выполнения
  - finished_at: ISO timestamp завершения
  - result: JSON с результатами парсинга
  - error: Сообщение об ошибке (если failed)
TTL: 24 часа (по умолчанию, настраивается через REDIS_JOB_TTL_SECONDS)
```

**Пример структуры result:**

```json
{
  "price": "1234 ₽",
  "in_stock": true,
  "duration_ms": 3500,
  "screenshot_size": 125000,
  "error": null,
  "parsed_at": "2025-10-01T08:00:30Z"
}
```

### Job Events (Pub/Sub канал)

```
CHANNEL: job_events
MESSAGES: JSON события об изменении статуса задач
FORMAT: {"redisJobId": "rjob_123", "status": "running", "result": {...}}
```

### Idempotency keys

```
KEY: idempotency:{key_value}
VALUE: {result_json}
TTL: 24 hours
```

### Rate limiting

```
KEY: ratelimit:{domain}
VALUE: {request_count}
TTL: 60 seconds
```

### Кэш результатов парсинга

```
KEY: parse_cache:{url_hash}
VALUE: {price, currency, in_stock}
TTL: 10 minutes
```

---

## 6) Миграции

Создание всех таблиц через Alembic:

```bash
# Создать новую миграцию
alembic revision --autogenerate -m "create initial schema"

# Применить миграции
alembic upgrade head

# Откатить миграцию
alembic downgrade -1
```

---

## Заключение

Это упрощенная модель данных для MVP версии PriceWatch. Модель содержит только необходимые таблицы для реализации основного функционала.

**Что можно добавить позже:**

- Таблицы аудита и job logs (см. [improvements.md](improvements.md#модель-данных))
- Сложная нормализация валют с exchange_rates
- Статистика доменов в отдельной таблице
- Теги для группировки наблюдений (в MVP не реализовано)
- Глобальный поиск (в MVP не реализовано)
- История наличия товара (в MVP показываем только текущий статус)
- Материализованные представления для аналитики

**Итого: 5 таблиц** - достаточно для упрощённого MVP
