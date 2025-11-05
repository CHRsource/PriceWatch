#!/bin/bash

# PriceWatch Deployment Script
# Безопасный деплой с использованием Docker Compose

set -e  # Выход при ошибке

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Функции для логирования
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Проверка аргументов
ENVIRONMENT=${1:-production}
IMAGE_TAG=${2:-latest}

log_info "Starting deployment for environment: $ENVIRONMENT"
log_info "Using image tag: $IMAGE_TAG"

# Путь к проекту
PROJECT_DIR="/opt/PriceWatch"
cd "$PROJECT_DIR"

# Функция для создания бэкапа
backup_data() {
    log_info "Creating backup..."
    BACKUP_DIR="$PROJECT_DIR/backups/$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$BACKUP_DIR"
    
    # Бэкап базы данных
    if docker ps | grep -q pricewatch-postgres; then
        log_info "Backing up PostgreSQL database..."
        docker exec pricewatch-postgres pg_dump -U postgres pricewatch > "$BACKUP_DIR/database.sql"
    fi
    
    # Бэкап volumes
    log_info "Backing up volumes..."
    docker run --rm \
        -v pricewatch_postgres_data:/data \
        -v "$BACKUP_DIR":/backup \
        alpine tar czf /backup/postgres_data.tar.gz -C /data .
    
    docker run --rm \
        -v pricewatch_redis_data:/data \
        -v "$BACKUP_DIR":/backup \
        alpine tar czf /backup/redis_data.tar.gz -C /data .
    
    log_info "Backup completed: $BACKUP_DIR"
    
    # Удаление старых бэкапов (старше 7 дней)
    find "$PROJECT_DIR/backups" -type d -mtime +7 -exec rm -rf {} + 2>/dev/null || true
}

# Функция для восстановления из бэкапа
restore_backup() {
    log_warn "Restoring from latest backup..."
    LATEST_BACKUP=$(ls -td "$PROJECT_DIR/backups"/*/ | head -1)
    
    if [ -z "$LATEST_BACKUP" ]; then
        log_error "No backup found!"
        exit 1
    fi
    
    log_info "Restoring from: $LATEST_BACKUP"
    
    # Остановка контейнеров
    docker-compose down
    
    # Восстановление volumes
    docker run --rm \
        -v pricewatch_postgres_data:/data \
        -v "$LATEST_BACKUP":/backup \
        alpine sh -c "cd /data && tar xzf /backup/postgres_data.tar.gz"
    
    docker run --rm \
        -v pricewatch_redis_data:/data \
        -v "$LATEST_BACKUP":/backup \
        alpine sh -c "cd /data && tar xzf /backup/redis_data.tar.gz"
    
    # Запуск контейнеров
    docker-compose up -d
    
    log_info "Restore completed"
}

# Функция для проверки здоровья сервисов
health_check() {
    log_info "Checking service health..."
    
    local max_attempts=30
    local attempt=0
    
    while [ $attempt -lt $max_attempts ]; do
        if docker exec pricewatch-api node -e "require('http').get('http://localhost:3000/api/v1/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})" 2>/dev/null; then
            log_info "API is healthy"
            return 0
        fi
        
        attempt=$((attempt + 1))
        log_warn "Waiting for API to be healthy... (attempt $attempt/$max_attempts)"
        sleep 2
    done
    
    log_error "API health check failed"
    return 1
}

# Функция для отката
rollback() {
    log_warn "Rolling back to previous version..."
    restore_backup
}

# Основная логика деплоя
deploy() {
    # Создание бэкапа перед деплоем
    backup_data
    
    # Проверка наличия .env файла на сервере
    if [ ! -f "$PROJECT_DIR/api/.env" ]; then
        log_error ".env file not found at $PROJECT_DIR/api/.env"
        log_error "Please create it from api/.env.example and configure all required variables"
        exit 1
    fi
    
    # Сборка образов на сервере
    log_info "Building Docker images..."
    export IMAGE_TAG
    docker-compose build --no-cache
    
    # Остановка старых контейнеров
    log_info "Stopping old containers..."
    docker-compose down
    
    # Запуск новых контейнеров
    log_info "Starting new containers..."
    docker-compose up -d
    
    # Проверка здоровья
    if ! health_check; then
        log_error "Deployment failed! Rolling back..."
        rollback
        exit 1
    fi
    
    # Очистка старых образов
    log_info "Cleaning up old images..."
    docker image prune -f
    
    log_info "Deployment completed successfully!"
}

# Обработка команд
case "$1" in
    rollback)
        rollback
        ;;
    backup)
        backup_data
        ;;
    restore)
        restore_backup
        ;;
    *)
        deploy
        ;;
esac
