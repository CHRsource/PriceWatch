# Улучшения и масштабирование PriceWatch

Документ описывает возможные улучшения системы после реализации MVP. Эти фичи добавляют сложность, но могут быть полезны при дальнейшем развитии проекта.

## Содержание

- [Мониторинг и наблюдаемость](#мониторинг-и-наблюдаемость)
- [Хранилище файлов](#хранилище-файлов)
- [Инфраструктура](#инфраструктура)
- [Модель данных](#модель-данных)
- [Архитектура](#архитектура)

---

## Мониторинг и наблюдаемость

### Текущее состояние (MVP)

```mermaid
graph LR
    App[Application] -->|stdout/stderr| Logs[Docker Logs]
    App -->|/health| Health[Health Endpoint]
    App -->|INSERT| DB[(PostgreSQL<br/>metrics table)]
```

**Что есть:**

- Логи через `docker logs`
- Простой `/health` endpoint
- Метрики в таблице PostgreSQL

**Преимущества:**

- ✅ Просто настроить
- ✅ Нет дополнительных сервисов
- ✅ Достаточно для MVP

**Недостатки:**

- ❌ Логи теряются при пересоздании контейнера
- ❌ Нет визуализации метрик
- ❌ Сложно анализировать большие объемы логов

---

### Улучшение: Полный стек наблюдаемости

```mermaid
graph TB
    subgraph Apps["Application Services"]
        API[API]
        Worker[Worker]
    end
    
    API -->|metrics| Prom[Prometheus]
    Worker -->|metrics| Prom
    
    API -->|logs| Loki[Loki]
    Worker -->|logs| Loki
    
    Prom --> Graf[Grafana]
    Loki --> Graf
    
    Graf -->|alerts| Alert[Alertmanager]
    Alert -->|email/telegram| Users[Ops Team]
```

#### Что добавляется

**1. Prometheus (метрики)**

```yaml
# Примеры метрик
pricewatch_http_requests_total
pricewatch_http_request_duration_seconds
pricewatch_parse_success_total
pricewatch_parse_failure_total
pricewatch_queue_length
pricewatch_worker_tasks_active
```

**2. Grafana (дашборды)**

- Готовые дашборды для FastAPI (ID: 16699)
- Кастомные дашборды для бизнес-метрик
- Визуализация очередей RabbitMQ

**3. Loki (централизованные логи)**

- Агрегация логов со всех контейнеров
- Полнотекстовый поиск
- Retention policies (автоудаление старых логов)

**4. Alertmanager (алерты)**

```yaml
# Примеры алертов
- alert: HighErrorRate
  expr: rate(pricewatch_parse_failure_total[5m]) > 0.1
  
- alert: QueueBacklog
  expr: pricewatch_queue_length > 1000
  
- alert: APIDown
  expr: up{job="api"} == 0
```

#### Как внедрить

**Шаг 1:** Добавить в `docker-compose.yml`:

```yaml
services:
  prometheus:
    image: prom/prometheus:latest
    volumes:
      - ./ops/prometheus/prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus-data:/prometheus
    ports:
      - "9090:9090"

  grafana:
    image: grafana/grafana:latest
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin
    volumes:
      - grafana-data:/var/lib/grafana
      - ./ops/grafana/dashboards:/etc/grafana/provisioning/dashboards
    ports:
      - "3001:3000"

  loki:
    image: grafana/loki:latest
    ports:
      - "3100:3100"
    volumes:
      - loki-data:/loki

  promtail:
    image: grafana/promtail:latest
    volumes:
      - /var/log:/var/log
      - ./ops/promtail/config.yml:/etc/promtail/config.yml
```

**Шаг 2:** Добавить инструментацию в код:

```python
# api/app/main.py
from prometheus_fastapi_instrumentator import Instrumentator

app = FastAPI()
Instrumentator().instrument(app).expose(app)
```

**Шаг 3:** Настроить дашборды Grafana

**Время внедрения:** 1-2 дня
**Сложность:** Средняя

---

## Хранилище файлов

### Текущее состояние (MVP)

```mermaid
graph LR
    Worker[Worker] -->|save HTML| FS[Local Filesystem<br/>/data/snapshots/]
    API[API] -->|serve file| FS
    FS -->|mount| Docker[Docker Volume]
```

**Что есть:**

- Локальная файловая система
- Docker volume для персистентности
- Простая структура: `/data/snapshots/{watch_item_id}/{timestamp}.html`

**Преимущества:**

- ✅ Максимально просто
- ✅ Нет внешних зависимостей
- ✅ Быстрый доступ

**Недостатки:**

- ❌ Не масштабируется на несколько серверов
- ❌ Нет встроенной CDN
- ❌ Нет автоматического сжатия
- ❌ Бэкапы - часть volume

---

### Улучшение: MinIO / S3-compatible хранилище

```mermaid
graph TB
    Worker[Worker] -->|upload| MinIO[MinIO<br/>S3-compatible API]
    API[API] -->|signed URL| MinIO
    MinIO -->|serve| CDN[CloudFlare CDN<br/>опционально]
    CDN --> User[Пользователь]
    
    MinIO -->|replicate| Backup[Backup Storage]
```

#### Что добавляется

**1. MinIO (S3-compatible хранилище)**

```yaml
services:
  minio:
    image: minio/minio:latest
    command: server /data --console-address ":9001"
    environment:
      - MINIO_ROOT_USER=minioadmin
      - MINIO_ROOT_PASSWORD=minioadmin
    volumes:
      - minio-data:/data
    ports:
      - "9000:9000"  # API
      - "9001:9001"  # Console
```

**2. Bucket policies**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {"AWS": ["*"]},
      "Action": ["s3:GetObject"],
      "Resource": ["arn:aws:s3:::snapshots/*"]
    }
  ]
}
```

**3. Signed URLs для приватного доступа**

```python
from minio import Minio

client = Minio("minio:9000", access_key="...", secret_key="...")

# Генерация временной ссылки (24 часа)
url = client.presigned_get_object(
    "snapshots", 
    f"{watch_item_id}/{timestamp}.html",
    expires=timedelta(hours=24)
)
```

**4. Автоматическое сжатие и версионирование**

- Сжатие старых snapshot'ов (gzip)
- Lifecycle policies для удаления старых файлов
- Версионирование файлов

#### Миграция с локальной ФС на MinIO

**Скрипт миграции:**

```python
# scripts/migrate_to_minio.py
import os
from pathlib import Path
from minio import Minio

client = Minio("minio:9000", access_key="...", secret_key="...")

# Создать bucket
client.make_bucket("snapshots")

# Загрузить все файлы
snapshots_dir = Path("/data/snapshots")
for file_path in snapshots_dir.rglob("*.html"):
    relative_path = file_path.relative_to(snapshots_dir)
    client.fput_object("snapshots", str(relative_path), str(file_path))
    print(f"Uploaded: {relative_path}")
```

**Время внедрения:** 0.5-1 день
**Сложность:** Низкая-средняя

#### Когда стоит переходить на MinIO

- ✅ Больше 1000+ snapshot'ов
- ✅ Нужна CDN для быстрой загрузки
- ✅ Планируется несколько серверов (horizontal scaling)
- ✅ Нужны сложные политики хранения (lifecycle, versioning)

---

## Инфраструктура

### Текущее состояние (MVP)

**Ручное создание ВМ:**

1. Зайти в панель облачного провайдера
2. Создать Droplet/EC2 (4 CPU, 8GB RAM)
3. Настроить SSH ключи
4. Установить Docker вручную
5. Склонировать репозиторий
6. Запустить docker-compose

**Преимущества:**

- ✅ Быстро для одного сервера
- ✅ Понятно что происходит
- ✅ Не нужно изучать Terraform

**Недостатки:**

- ❌ Не воспроизводимо
- ❌ Ручные ошибки
- ❌ Сложно создать staging окружение
- ❌ Нет документации конфигурации

---

### Улучшение: Infrastructure as Code (Terraform)

```mermaid
graph TD
    Dev[Разработчик] -->|terraform apply| TF[Terraform]
    TF -->|API calls| Cloud[Cloud Provider<br/>DigitalOcean/AWS]
    Cloud -->|provision| VM1[Production VM]
    Cloud -->|provision| VM2[Staging VM]
    Cloud -->|configure| FW[Firewall Rules]
    Cloud -->|attach| Vol[Backup Volume]
```

#### Структура Terraform конфигурации

```
infra/terraform/
├── modules/
│   ├── vm/
│   │   ├── main.tf          # Создание ВМ
│   │   ├── variables.tf     # Параметры (CPU, RAM)
│   │   └── outputs.tf       # IP адрес
│   ├── firewall/
│   │   └── main.tf          # Правила (22, 80, 443)
│   └── backup/
│       └── main.tf          # Volume для бэкапов
├── envs/
│   ├── staging/
│   │   ├── main.tf          # 2 CPU, 4GB RAM
│   │   └── terraform.tfvars
│   └── prod/
│       ├── main.tf          # 4 CPU, 8GB RAM
│       └── terraform.tfvars
└── providers.tf             # DigitalOcean/AWS config
```

#### Пример конфигурации (DigitalOcean)

```hcl
# infra/terraform/envs/prod/main.tf
terraform {
  required_providers {
    digitalocean = {
      source  = "digitalocean/digitalocean"
      version = "~> 2.0"
    }
  }
}

provider "digitalocean" {
  token = var.do_token
}

module "pricewatch_vm" {
  source = "../../modules/vm"
  
  name   = "pricewatch-prod"
  size   = "s-2vcpu-4gb"
  region = "fra1"
  image  = "ubuntu-22-04-x64"
  
  ssh_keys = [var.ssh_fingerprint]
}

module "firewall" {
  source = "../../modules/firewall"
  
  droplet_ids = [module.pricewatch_vm.id]
  
  inbound_rules = [
    { port = 22,  source = "0.0.0.0/0" },
    { port = 80,  source = "0.0.0.0/0" },
    { port = 443, source = "0.0.0.0/0" }
  ]
}

output "vm_ip" {
  value = module.pricewatch_vm.ipv4_address
}
```

#### Использование

```bash
# Инициализация
cd infra/terraform/envs/prod
terraform init

# Просмотр изменений
terraform plan

# Применение (создание инфраструктуры)
terraform apply

# Получить IP адрес
terraform output vm_ip

# Удаление всей инфраструктуры
terraform destroy
```

#### Преимущества

- ✅ Воспроизводимо - можно пересоздать за 5 минут
- ✅ Версионируется в Git
- ✅ Легко создать staging окружение
- ✅ Документация конфигурации в коде
- ✅ Модульность - переиспользование

**Время внедрения:** 2-3 дня (включая изучение)
**Сложность:** Средняя

#### Когда стоит использовать Terraform

- ✅ Нужно несколько окружений (staging, prod)
- ✅ Планируется частое пересоздание инфраструктуры
- ✅ Команда > 2 человек (нужна стандартизация)
- ✅ Проект будет развиваться долго

---

## Модель данных

### Текущее состояние (MVP)

**Упрощенная модель (5-7 таблиц):**

```mermaid
erDiagram
    users ||--o{ watch_items : creates
    watch_items ||--o{ price_history : has
    watch_items ||--o{ notifications : triggers
    watch_items }o--|| source_rules : uses
    
    users {
        uuid id PK
        string email
        string password_hash
        timestamp created_at
    }
    
    watch_items {
        uuid id PK
        uuid user_id FK
        string url
        decimal threshold_price
        enum status
    }
    
    price_history {
        uuid id PK
        uuid watch_item_id FK
        decimal price
        boolean in_stock
        timestamp checked_at
    }
```

**Что НЕ включено:**

- Job logs
- Audit logs
- Domain statistics
- Exchange rates
- Materialized views

---

### Улучшение: Расширенная модель данных

#### Добавляемые таблицы

**1. Job Execution Log**

```sql
CREATE TABLE job_log (
    id UUID PRIMARY KEY,
    watch_item_id UUID REFERENCES watch_items(id),
    status VARCHAR(20),  -- 'success', 'failed', 'timeout'
    started_at TIMESTAMP,
    finished_at TIMESTAMP,
    error_message TEXT,
    retry_count INTEGER,
    snapshot_path VARCHAR(500)
);

-- Индекс для поиска неуспешных задач
CREATE INDEX idx_job_log_status_time 
ON job_log(status, started_at DESC);
```

**Применение:** Отладка, анализ проблемных доменов

---

**2. Audit Log (аудит действий пользователя)**

```sql
CREATE TABLE audit_log (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    action VARCHAR(50),  -- 'watch_item.create', 'watch_item.delete'
    entity_type VARCHAR(50),
    entity_id UUID,
    changes JSONB,  -- {"old": {...}, "new": {...}}
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP
);

-- Партиционирование по месяцам
CREATE TABLE audit_log_2024_01 PARTITION OF audit_log
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

**Применение:** Compliance, расследование инцидентов

---

**3. Domain Statistics (статистика по магазинам)**

```sql
CREATE TABLE domain_stats (
    id UUID PRIMARY KEY,
    domain VARCHAR(255) UNIQUE,
    total_checks INTEGER DEFAULT 0,
    successful_checks INTEGER DEFAULT 0,
    failed_checks INTEGER DEFAULT 0,
    avg_response_time_ms INTEGER,
    last_check_at TIMESTAMP,
    is_blocked BOOLEAN DEFAULT FALSE,
    blocked_until TIMESTAMP
);

-- Материализованное представление для аналитики
CREATE MATERIALIZED VIEW domain_health AS
SELECT 
    domain,
    ROUND(100.0 * successful_checks / NULLIF(total_checks, 0), 2) AS success_rate,
    avg_response_time_ms,
    last_check_at
FROM domain_stats
WHERE total_checks > 10
ORDER BY success_rate DESC;

-- Обновление каждый час
REFRESH MATERIALIZED VIEW CONCURRENTLY domain_health;
```

**Применение:** Приоритизация проблемных доменов, rate limiting

---

**4. Exchange Rates (для нормализации цен)**

```sql
CREATE TABLE exchange_rates (
    id UUID PRIMARY KEY,
    from_currency CHAR(3),  -- 'USD', 'EUR', 'RUB'
    to_currency CHAR(3),    -- 'USD'
    rate DECIMAL(12, 6),
    valid_from TIMESTAMP,
    valid_to TIMESTAMP,
    UNIQUE(from_currency, to_currency, valid_from)
);

-- Функция для конвертации
CREATE FUNCTION convert_price(
    amount DECIMAL, 
    from_curr CHAR(3), 
    to_curr CHAR(3),
    at_date TIMESTAMP DEFAULT NOW()
) RETURNS DECIMAL AS $$
    SELECT amount * rate FROM exchange_rates
    WHERE from_currency = from_curr
      AND to_currency = to_curr
      AND at_date BETWEEN valid_from AND valid_to
    LIMIT 1;
$$ LANGUAGE SQL;
```

**Применение:** Сравнение цен в разных валютах

---

**5. Notification Queue (продвинутые уведомления)**

```sql
CREATE TABLE notification_queue (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    watch_item_id UUID REFERENCES watch_items(id),
    channel VARCHAR(20),  -- 'email', 'telegram', 'webhook'
    priority INTEGER DEFAULT 0,
    payload JSONB,
    status VARCHAR(20),  -- 'pending', 'sent', 'failed'
    attempts INTEGER DEFAULT 0,
    scheduled_at TIMESTAMP,
    sent_at TIMESTAMP,
    error_message TEXT
);

-- Индекс для обработки очереди
CREATE INDEX idx_notification_queue_processing 
ON notification_queue(status, priority DESC, scheduled_at ASC)
WHERE status = 'pending';
```

**Применение:** Батчинг уведомлений, retry logic, rate limiting

---

#### Диаграмма расширенной модели

```mermaid
erDiagram
    users ||--o{ watch_items : creates
    users ||--o{ audit_log : generates
    users ||--o{ notification_queue : receives
    
    watch_items ||--o{ price_history : has
    watch_items ||--o{ job_log : executes
    watch_items ||--o{ notification_queue : triggers
    watch_items }o--|| source_rules : uses
    watch_items }o--|| domain_stats : belongs_to
    
    price_history }o--|| exchange_rates : converts
    
    job_log {
        uuid id PK
        uuid watch_item_id FK
        string status
        timestamp started_at
        timestamp finished_at
        text error_message
    }
    
    audit_log {
        uuid id PK
        uuid user_id FK
        string action
        jsonb changes
        inet ip_address
        timestamp created_at
    }
    
    domain_stats {
        uuid id PK
        string domain
        int total_checks
        int successful_checks
        float success_rate
    }
    
    exchange_rates {
        uuid id PK
        char from_currency
        char to_currency
        decimal rate
        timestamp valid_from
    }
```

**Время внедрения:** 3-5 дней
**Сложность:** Средняя-высокая

#### Когда стоит расширять модель

- ✅ Нужен детальный аудит действий (compliance)
- ✅ Проблемы с определенными доменами (нужна статистика)
- ✅ Поддержка нескольких валют
- ✅ Сложная логика уведомлений (приоритеты, батчинг)
- ✅ Больше 1000+ пользователей

---

## Архитектура

### Возможные улучшения

#### 1. **Кэширование с Redis**

**Что кэшировать:**

- Результаты парсинга (TTL 5-10 минут)
- Списки watch items пользователя
- Source rules (редко меняются)
- Rate limiting counters

```python
# Пример кэширования
import redis

cache = redis.Redis(host='redis', port=6379, db=0)

def get_price(url: str) -> Optional[Decimal]:
    # Проверить кэш
    cached = cache.get(f"price:{url}")
    if cached:
        return Decimal(cached)
    
    # Парсинг
    price = parse_price_from_url(url)
    
    # Сохранить в кэш на 10 минут
    cache.setex(f"price:{url}", 600, str(price))
    
    return price
```

---

#### 2. **Webhook уведомления**

Позволить пользователям настраивать webhook для интеграций:

```python
class WatchItem(Base):
    # ...
    webhook_url: str = Column(String, nullable=True)
    webhook_secret: str = Column(String, nullable=True)

# При изменении цены
async def notify_webhook(watch_item: WatchItem, price: Decimal):
    payload = {
        "event": "price_changed",
        "watch_item_id": str(watch_item.id),
        "new_price": float(price),
        "timestamp": datetime.utcnow().isoformat()
    }
    
    signature = hmac.new(
        watch_item.webhook_secret.encode(),
        json.dumps(payload).encode(),
        hashlib.sha256
    ).hexdigest()
    
    async with httpx.AsyncClient() as client:
        await client.post(
            watch_item.webhook_url,
            json=payload,
            headers={"X-Signature": signature}
        )
```

---

#### 3. **Horizontal Scaling (несколько воркеров)**

```yaml
# docker-compose.yml
services:
  worker-1:
    <<: *worker-common
    command: celery -A app.tasks worker -Q parse-queue-1
    
  worker-2:
    <<: *worker-common
    command: celery -A app.tasks worker -Q parse-queue-2
    
  worker-3:
    <<: *worker-common
    command: celery -A app.tasks worker -Q notification-queue
```

**Load balancing по доменам:**

```python
# Отправка в разные очереди в зависимости от домена
domain_hash = hash(urlparse(url).netloc) % 2
queue_name = f"parse-queue-{domain_hash + 1}"
task.apply_async(args=[url], queue=queue_name)
```

---

#### 4. **GraphQL API (вместо REST)**

Для сложных запросов с вложенными данными:

```graphql
query {
  watchItems(userId: "123") {
    id
    url
    status
    priceHistory(limit: 10) {
      price
      checkedAt
    }
    notifications(limit: 5) {
      type
      sentAt
    }
  }
}
```

**Время внедрения:** 5-7 дней
**Сложность:** Высокая

---

## Заключение

Все эти улучшения добавляют сложность, но могут быть полезны при масштабировании проекта. Рекомендуется внедрять их постепенно, только когда появляется реальная необходимость.

**Приоритеты:**

1. 🥇 **Мониторинг (Prometheus/Grafana)** - самое полезное улучшение
2. 🥈 **MinIO** - при росте числа snapshot'ов
3. 🥉 **Terraform** - если нужно несколько окружений
4. **Расширенная модель БД** - для аналитики и аудита
5. **Архитектурные улучшения** - при серьезном росте нагрузки
