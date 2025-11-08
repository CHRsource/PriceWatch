# Развертывание PriceWatch

Документ описывает процесс развертывания системы PriceWatch от локальной разработки до production-окружения.

## Содержание

- [Обзор стратегии](#обзор-стратегии)
- [Требования к инфраструктуре](#требования-к-инфраструктуре)
- [Локальная разработка](#локальная-разработка)
- [Развертывание на Production](#развертывание-на-production)
- [CI/CD Pipeline](#cicd-pipeline)
- [Резервное копирование](#резервное-копирование)

---

## Обзор стратегии

### Архитектура развертывания

PriceWatch использует контейнеризированную архитектуру с полной изоляцией сервисов:

```mermaid
graph TB
    subgraph VM["Production VM"]
        subgraph App["Application Layer"]
            Web[Web UI<br/>Next.js]
            API[API<br/>FastAPI]
            Worker[Worker<br/>Celery]
        end
        
        Nginx[Nginx<br/>Reverse Proxy]
        
        subgraph Data["Data Layer"]
            Postgres[(PostgreSQL)]
            Rabbit[RabbitMQ]
            Minio[(MinIO)]
        end
        
        Web --> Nginx
        API --> Nginx
        Nginx --> Internet((Internet))
        
        API --> Postgres
        API --> Rabbit
        API --> Redis[(Redis)]
        Worker --> Rabbit
        Worker --> Postgres
        Worker --> Redis
        
        API -->|logs| Logs[Docker Logs]
        Worker -->|logs| Logs
    end
    
    Users[Пользователи] --> Internet
    
    style VM fill:#f9f9f9,stroke:#333,stroke-width:3px
    style App fill:#e3f2fd
    style Data fill:#fff3e0
```

### Принципы развертывания

1. **Инфраструктура как код (IaC):** Terraform для создания облачных ресурсов
2. **Контейнеризация:** Все сервисы работают в Docker-контейнерах
3. **Декларативность:** docker-compose описывает желаемое состояние системы
4. **Воспроизводимость:** Одинаковая конфигурация для dev/staging/prod (различия только в `.env`)
5. **Простая наблюдаемость:** Логи через Docker, health checks, метрики в БД (расширенный мониторинг опционально)

### Окружения

```mermaid
graph LR
    Dev[Local Dev<br/>Docker Desktop<br/>localhost]
    Prod[Production<br/>1 VM: 4CPU/8GB<br/>pricewatch.app]
    
    Dev -->|git push| CI[CI/CD<br/>GitHub Actions]
    CI -->|manual deploy| Prod
    
    style Dev fill:#90caf9
    style Prod fill:#81c784
    style CI fill:#ce93d8
```

| Окружение | Назначение | Инфраструктура | Доступ |
|-----------|-----------|----------------|--------|
| **Local** | Разработка и тестирование | Docker Desktop | localhost |
| **Production** | Рабочая система | 1 ВМ (4 CPU, 8GB RAM) | pricewatch.app |

> **Примечание:** Staging окружение намеренно упрощено для MVP. Все тестирование происходит локально перед деплоем в production. При необходимости staging можно добавить позже.

---

## Требования к инфраструктуре

### Локальная разработка

- **OS:** Windows 10+, macOS 11+, Linux (Ubuntu 20.04+)
- **CPU:** 2 ядра
- **RAM:** 8 GB
- **Диск:** 20 GB свободного места
- **ПО:**
  - Docker Desktop 20.10+ (или Docker Engine + Docker Compose)
  - Git
  - Make (опционально)

### Production

- **ВМ:** 4 vCPU, 8 GB RAM, 80 GB SSD
- **OS:** Ubuntu 22.04 LTS
- **Network:** Публичный IP, открыты порты 80, 443
- **Backup:** Дополнительный диск 100 GB для бэкапов

### Облачные провайдеры

Поддерживаемые провайдеры:

- Yandex Cloud

> **Примечание:** Terraform конфигурация для автоматизации создания инфраструктуры опциональна. Для MVP достаточно ручного создания ВМ через веб-интерфейс провайдера. Пример Terraform конфигурации см. в [improvements.md](improvements.md#инфраструктура).

---

## Локальная разработка

### Быстрый старт

```bash
# 1. Клонирование репозитория
git clone https://github.com/your-org/pricewatch.git
cd pricewatch

# 2. Настройка переменных окружения
cp deploy/.env.example deploy/.env
# Отредактируйте deploy/.env (установите пароли, API ключи)

# 3. Запуск всех сервисов
docker compose -f deploy/compose.dev.yml up -d

# 4. Применение миграций БД
docker compose -f deploy/compose.dev.yml exec api alembic upgrade head

# 5. Загрузка тестовых данных (опционально)
docker compose -f deploy/compose.dev.yml exec api python scripts/seed_data.py
```

### Переменные окружения (.env)

Основные переменные для локальной разработки:

```bash
# База данных
POSTGRES_HOST=postgres
POSTGRES_PORT=5432
POSTGRES_DB=pricewatch
POSTGRES_USER=pricewatch
POSTGRES_PASSWORD=your_password_here

# RabbitMQ
RABBITMQ_HOST=rabbitmq
RABBITMQ_USER=pricewatch
RABBITMQ_PASSWORD=your_password_here

# Redis
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=your_password_here

# API
API_SECRET_KEY=generate_with_openssl_rand_hex_32
API_PORT=8000

# LLM для автоопределения селекторов
LLM_PROVIDER=openai
LLM_API_KEY=sk-...
LLM_MODEL=gpt-5-mini

# Email уведомления
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=app_password

# Telegram бот
TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
```

### Доступ к сервисам

| Сервис | URL | Учетные данные |
|--------|-----|----------------|
| Web UI | <http://localhost:3000> | - |
| API Swagger | <http://localhost:8000/docs> | - |
|Grafana | <http://localhost:3001> | admin / admin |
| RabbitMQ | <http://localhost:15672> | pricewatch / password |
| MinIO | <http://localhost:9001> | minioadmin / password |

### Полезные команды

```bash
# Просмотр логов
docker compose -f deploy/compose.dev.yml logs -f api
docker compose -f deploy/compose.dev.yml logs -f worker

# Остановка всех сервисов
docker compose -f deploy/compose.dev.yml down

# Полная очистка (удаление данных БД)
docker compose -f deploy/compose.dev.yml down -v

# Пересборка после изменения Dockerfile
docker compose -f deploy/compose.dev.yml build api
docker compose -f deploy/compose.dev.yml up -d api
```

---

## Развертывание на Production

### Подготовка сервера

#### 1. Создание инфраструктуры (Terraform)

```bash
cd infra/terraform/envs/prod

# Инициализация
terraform init

# Просмотр изменений
terraform plan

# Создание ресурсов
terraform apply
```

#### 2. Базовая настройка сервера

```bash
# SSH подключение
ssh root@<server-ip>

# Обновление системы
apt update && apt upgrade -y

# Установка Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
apt install docker-compose-plugin -y

# Создание пользователя deploy
adduser --disabled-password --gecos "" deploy
usermod -aG docker deploy
mkdir -p /home/deploy/.ssh
cp ~/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh

# Настройка firewall
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

#### 3. SSL сертификат

```bash
# Установка Certbot
apt install certbot -y

# Получение сертификата
certbot certonly --standalone \
  -d pricewatch.app \
  --agree-tos \
  -m admin@pricewatch.app
```

### Процесс развертывания

```mermaid
flowchart TD
    Start([Начало развертывания]) --> Clone[Клонирование репозитория]
    Clone --> Config[Настройка .env файла]
    Config --> Pull[Загрузка Docker образов]
    Pull --> Build[Сборка образов]
    Build --> Migrate[Применение миграций БД]
    Migrate --> Up[Запуск контейнеров]
    Up --> Health{Health Check<br/>OK?}
    Health -->|Да| Monitor[Настройка мониторинга]
    Health -->|Нет| Debug[Проверка логов]
    Debug --> Fix[Исправление ошибок]
    Fix --> Up
    Monitor --> Backup[Настройка бэкапов]
    Backup --> End([Развертывание завершено])
    
    style Start fill:#4caf50
    style End fill:#4caf50
    style Health fill:#ff9800
    style Debug fill:#f44336
```

### Развертывание

```bash
# Переключение на пользователя deploy
su - deploy
cd ~
mkdir -p pricewatch
cd pricewatch

# Клонирование
git clone https://github.com/your-org/pricewatch.git .

# Настройка .env для production
cp deploy/.env.production deploy/.env
nano deploy/.env  # Отредактируйте переменные

# Запуск
docker compose -f deploy/compose.prod.yml pull
docker compose -f deploy/compose.prod.yml build
docker compose -f deploy/compose.prod.yml run --rm api alembic upgrade head
docker compose -f deploy/compose.prod.yml up -d

# Проверка
docker compose -f deploy/compose.prod.yml ps
curl https://pricewatch.app/health
```

---

## CI/CD Pipeline

> **Примечание для MVP:** Упрощенный pipeline для студенческого проекта. Расширенная версия с Docker Registry и staging окружением описана в [improvements.md](improvements.md).

### Схема pipeline

```mermaid
flowchart LR
    A[Git Push<br/>to main] --> B[Lint + Test]
    B -->|Pass| C[Manual Deploy]
    C --> D[SSH to Server]
    D --> E[git pull]
    E --> F[docker compose up -d]
    
    style A fill:#64b5f6
    style B fill:#fff176
    style C fill:#ff9800
    style D fill:#4db6ac
    style E fill:#4db6ac
    style F fill:#81c784
```

### GitHub Actions (рекомендуется)

Создайте `.github/workflows/ci.yml`:

```yaml
name: CI/CD

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  lint-and-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.11'
      
      - name: Lint API
        run: |
          cd api
          pip install black ruff
          black --check .
          ruff check .
      
      - name: Test API
        run: |
          cd api
          pip install -r requirements.txt -r requirements-dev.txt
          pytest tests/ --cov=app --cov-report=term
      
      - name: Lint Web
        run: |
          cd web
          npm install
          npm run lint
  
  deploy:
    needs: lint-and-test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    environment: production
    steps:
      - name: Deploy to production
        uses: appleboy/ssh-action@v0.1.10
        with:
          host: ${{ secrets.PROD_SERVER_IP }}
          username: deploy
          key: ${{ secrets.SSH_PRIVATE_KEY }}
          script: |
            cd ~/pricewatch
            git pull origin main
            docker compose -f deploy/compose.prod.yml up -d --build
            docker compose -f deploy/compose.prod.yml exec -T api alembic upgrade head
```

**Настройка секретов в GitHub:**

1. Перейти в **Settings → Secrets → Actions**
2. Добавить секреты:
   - `PROD_SERVER_IP` - IP адрес сервера
   - `SSH_PRIVATE_KEY` - приватный SSH ключ для доступа

### Альтернатива: Простой деплой через SSH

Если не нужен CI, можно деплоить вручную:

```bash
# Локально
git push origin main

# На сервере (или через SSH)
ssh deploy@YOUR_SERVER_IP
cd ~/pricewatch
git pull origin main
docker compose -f deploy/compose.prod.yml up -d --build
docker compose -f deploy/compose.prod.yml exec api alembic upgrade head
```

### Pre-commit hooks (локальная проверка)

Установите pre-commit для проверки кода перед коммитом:

```bash
# Установка
pip install pre-commit
cd pricewatch
pre-commit install

# Создайте .pre-commit-config.yaml
cat > .pre-commit-config.yaml << 'EOF'
repos:
  - repo: https://github.com/psf/black
    rev: 23.12.0
    hooks:
      - id: black
        language_version: python3.11
  
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.1.9
    hooks:
      - id: ruff
        args: [--fix]
EOF
```

Теперь при каждом `git commit` будут автоматически запускаться линтеры.

---

## Резервное копирование

### Автоматические бэкапы

Создайте скрипт `/home/deploy/backup-db.sh`:

```bash
#!/bin/bash
set -e

BACKUP_DIR="/backup/postgres"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/pricewatch_$TIMESTAMP.sql.gz"

mkdir -p $BACKUP_DIR

cd /home/deploy/pricewatch
docker compose -f deploy/compose.prod.yml exec -T postgres \
  pg_dump -U pricewatch pricewatch | gzip > $BACKUP_FILE

echo "Backup created: $BACKUP_FILE"

# Удаление старых бэкапов (>30 дней)
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete
```

Добавьте в crontab:

```bash
# Открыть crontab
crontab -e

# Добавить строку
0 3 * * * /home/deploy/backup-db.sh >> /var/log/backup.log 2>&1
```

### Восстановление

```bash
# Остановка сервисов
docker compose -f deploy/compose.prod.yml stop api worker

# Восстановление
gunzip < /backup/postgres/pricewatch_20251004_030000.sql.gz | \
  docker compose -f deploy/compose.prod.yml exec -T postgres \
  psql -U pricewatch pricewatch

# Запуск сервисов
docker compose -f deploy/compose.prod.yml start api worker
```

---

## Обновление и масштабирование

### Стратегия обновления

```mermaid
sequenceDiagram
    participant Dev as Разработчик
    participant Git as Git Repository
    participant CI as CI/CD
    participant Old as Old Container
    participant New as New Container
    participant LB as Load Balancer
    participant Users as Пользователи
    
    Dev->>Git: git push
    Git->>CI: trigger pipeline
    CI->>CI: build new image
    CI->>New: deploy new container
    New->>New: health check
    New-->>LB: ready
    LB->>LB: switch traffic
    LB->>New: route requests
    Old->>Old: graceful shutdown
    Note over Old: drain connections
    Old-->>CI: stopped
    Users->>LB: requests
    LB->>New: forward
    New->>Users: response
```

### Обновление без downtime

```bash
# Обновление API
docker compose pull api
docker compose up -d --no-deps api

# Обновление Worker
docker compose pull worker
docker compose up -d --no-deps worker
```

### Масштабирование

```mermaid
graph TB
    subgraph Before["До масштабирования"]
        API1[API]
        Worker1[Worker]
        LB1[Load Balancer]
        LB1 --> API1
    end
    
    subgraph After["После масштабирования"]
        API2[API #1]
        API3[API #2]
        API4[API #3]
        Worker2[Worker #1]
        Worker3[Worker #2]
        Worker4[Worker #3]
        Worker5[Worker #4]
        LB2[Load Balancer]
        LB2 --> API2
        LB2 --> API3
        LB2 --> API4
    end
    
    Before -.->|docker compose<br/>up -d --scale| After
    
    style Before fill:#ffcdd2
    style After fill:#c8e6c9
```

```bash
# Увеличение воркеров
docker compose up -d --scale worker=4

# Увеличение API инстансов
docker compose up -d --scale api=3
```

### Откат

```bash
cd ~/pricewatch
git checkout v1.2.3  # Предыдущая версия
docker compose up -d --build
```

---

## Планировщик задач (Scheduler)

### Обзор

Планировщик автоматически проверяет отслеживаемые товары (`watch_items`) согласно их интервалу проверки (`check_interval_min`). Это избавляет пользователей от необходимости вручную запускать проверку цен.

### Архитектура

```mermaid
graph LR
    Scheduler[Scheduler<br/>@Interval 60s] --> Query[Запрос БД<br/>due items]
    Query --> Enqueue[Создание jobs<br/>JobService]
    Enqueue --> Redis[(Redis Queue)]
    Redis --> Worker[Python Worker]
    Worker --> Update[Обновление<br/>price_history]
```

### Конфигурация

Планировщик настраивается через переменные окружения в `.env`:

```bash
# Scheduler (для автоматической проверки watch items)
SCHEDULER_ENABLED=true
SCHEDULER_INTERVAL_MS=60000
SCHEDULER_BATCH_LIMIT=100
```

| Переменная | Описание | По умолчанию |
|-----------|----------|--------------|
| `SCHEDULER_ENABLED` | Включить/выключить планировщик | `true` |
| `SCHEDULER_INTERVAL_MS` | Интервал запуска в миллисекундах | `60000` (1 минута) |
| `SCHEDULER_BATCH_LIMIT` | Максимальное количество items за один цикл | `100` |

### Логика работы

1. **Каждую минуту** планировщик выполняет запрос:
   ```sql
   SELECT * FROM watch_items 
   WHERE status = 'active' 
   AND (last_checked_at IS NULL 
        OR last_checked_at <= NOW() - check_interval_min * INTERVAL '1 minute')
   ORDER BY last_checked_at ASC NULLS FIRST
   LIMIT 100;
   ```

2. Для каждого найденного item:
   - Создает задачу через `JobService.createScanJob()`
   - Устанавливает `status = 'pending'` и `last_checked_at = NOW()`
   - Это предотвращает дублирование задач

3. Worker обрабатывает задачи и обновляет:
   - `status` → `running` → `active`
   - `price_history` с новыми данными
   - SSE события для real-time обновлений UI

### Важные ограничения

⚠️ **Для MVP используется single-instance deployment:**

- Только **один экземпляр API** должен запускать планировщик
- При масштабировании API (несколько реплик) только одна должна иметь `SCHEDULER_ENABLED=true`
- В будущем можно добавить distributed lock через Redis (см. [improvements.md](improvements.md))

### Индексы БД

Для эффективной работы планировщика создан композитный индекс:

```sql
CREATE INDEX idx_watch_items_scheduler 
ON watch_items (status, last_checked_at);
```

Применить индекс:

```bash
# Локально
docker compose exec postgres psql -U pricewatch pricewatch < api/migrations/001_add_scheduler_index.sql

# Production
docker compose -f deploy/compose.prod.yml exec postgres psql -U pricewatch pricewatch < api/migrations/001_add_scheduler_index.sql
```

### Мониторинг планировщика

Логи планировщика содержат структурированную информацию:

```bash
# Просмотр логов планировщика
docker compose logs -f api | grep "WatchItemSchedulerService"
```

Пример лога успешного запуска:

```
[WatchItemSchedulerService] Found 15 due watch items to check
[WatchItemSchedulerService] Scheduler run completed: found=15, enqueued=15, errors=0, duration=234ms
```

Пример лога с ошибками:

```
[WatchItemSchedulerService] Failed to enqueue watch item abc-123: Redis connection failed
[WatchItemSchedulerService] Scheduler run completed: found=20, enqueued=18, errors=2, duration=456ms
```

### Ручной запуск (отладка)

Для тестирования можно вручную вызвать планировщик (добавить в API контроллер при необходимости):

```typescript
// В development окружении можно добавить endpoint
@Get('debug/trigger-scheduler')
@UseGuards(AdminGuard)
async triggerScheduler() {
  return await this.schedulerService.triggerManually();
}
```

### Отключение планировщика

Если нужно временно отключить автоматические проверки:

```bash
# В .env
SCHEDULER_ENABLED=false

# Перезапуск API
docker compose restart api
```

---

## Мониторинг

### Ключевые метрики

После развертывания доступны метрики в Prometheus и дашборды в Grafana:

- **API производительность:** `pricewatch_http_request_duration_seconds`
- **Очереди:** `pricewatch_queue_length`
- **Ошибки парсинга:** `pricewatch_job_failures_total`
- **Успешность:** `pricewatch_parse_success_ratio`

### Доступ к Grafana

```text
URL: https://pricewatch.app/grafana
Login: admin
Password: (см. в .env файле)
```

Импортируйте готовые дашборды:

- FastAPI metrics: ID `16699`
- PostgreSQL: ID `9628`
- RabbitMQ: ID `10991`

---

## Troubleshooting

### Проблемы с контейнерами

```bash
# Статус
docker compose ps

# Логи
docker compose logs -f api
docker compose logs | grep ERROR

# Перезапуск
docker compose restart api

# Полная пересборка
docker compose down
docker compose build --no-cache
docker compose up -d
```

### Проблемы с БД

```bash
# Подключение
docker compose exec postgres psql -U pricewatch

# Проверка соединений
SELECT count(*) FROM pg_stat_activity;

# Размер БД
SELECT pg_size_pretty(pg_database_size('pricewatch'));
```

### Проблемы с очередями

```bash
# Статус RabbitMQ
docker compose exec rabbitmq rabbitmqctl status

# Очереди
docker compose exec rabbitmq rabbitmqctl list_queues

# Очистка очереди
docker compose exec rabbitmq rabbitmqctl purge_queue queue.check
```

---

## Заключение

Документ охватывает основные аспекты развертывания PriceWatch. Для детальной информации см.:

- [runbook.md](runbook.md) - операционные процедуры
- [README.md](../README.md) - описание проекта
- `infra/terraform/` - конфигурация инфраструктуры
- `deploy/` - docker-compose файлы
