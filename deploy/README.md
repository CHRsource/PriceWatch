# PriceWatch CI/CD Deployment Guide

Полное руководство по настройке и использованию CI/CD для PriceWatch с использованием GitLab CI/CD и Docker Compose.

## 📋 Содержание

- [Архитектура](#архитектура)
- [Предварительные требования](#предварительные-требования)
- [Настройка сервера](#настройка-сервера)
- [Настройка GitLab CI/CD](#настройка-gitlab-cicd)
- [Процесс деплоя](#процесс-деплоя)
- [Управление окружениями](#управление-окружениями)
- [Резервное копирование и восстановление](#резервное-копирование-и-восстановление)
- [Откат версии](#откат-версии)
- [Мониторинг и логи](#мониторинг-и-логи)
- [Troubleshooting](#troubleshooting)

## 🏗 Архитектура

```
GitLab CI/CD Pipeline
├── Build Stage
│   ├── build:api (Docker образ API)
│   ├── build:web (Docker образ Web)
│   └── build:worker (Docker образ Worker)
├── Test Stage
│   ├── test:api (Unit + E2E тесты)
│   └── test:web (Unit тесты)
└── Deploy Stage
    ├── deploy:staging (Деплой на staging)
    ├── deploy:production (Деплой на production)
    └── rollback:production (Откат на предыдущую версию)
```

## 📦 Предварительные требования

### На сервере

- Ubuntu 20.04+ или другой Linux дистрибутив
- Docker 24.0+
- Docker Compose 2.0+
- Минимум 2GB RAM, 20GB диск
- Открытые порты: 80, 443 (для веб-трафика)

### В GitLab

- GitLab аккаунт с правами на проект
- GitLab Runner (shared или dedicated)
- Container Registry включен

## 🖥 Настройка сервера

### 1. Установка Docker и Docker Compose

```bash
# Обновление системы
sudo apt update && sudo apt upgrade -y

# Установка Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Добавление пользователя в группу docker
sudo usermod -aG docker $USER

# Установка Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Проверка установки
docker --version
docker-compose --version
```

### 2. Создание директории проекта

```bash
# Создание директории
sudo mkdir -p /opt/PriceWatch
sudo chown $USER:$USER /opt/PriceWatch

# Создание поддиректорий
cd /opt/PriceWatch
mkdir -p backups deploy/env deploy/scripts
```

### 3. Настройка SSH для CI/CD

```bash
# Генерация SSH ключа (если еще не создан)
ssh-keygen -t ed25519 -C "gitlab-ci-deploy" -f ~/.ssh/gitlab_deploy

# Добавление публичного ключа в authorized_keys
cat ~/.ssh/gitlab_deploy.pub >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys

# Вывод приватного ключа (для добавления в GitLab CI/CD Variables)
cat ~/.ssh/gitlab_deploy
```

### 4. Получение SSH known_hosts

```bash
# Получение fingerprint сервера
ssh-keyscan -H your-server-ip-or-domain
```

## 🔧 Настройка GitLab CI/CD

### 1. Настройка CI/CD Variables

Перейдите в GitLab: **Settings → CI/CD → Variables** и добавьте следующие переменные:

#### Обязательные переменные

| Переменная | Тип | Защищена | Маскирована | Значение |
|------------|-----|----------|-------------|----------|
| `SSH_PRIVATE_KEY` | Variable | ✅ | ✅ | Приватный SSH ключ (из `~/.ssh/gitlab_deploy`) |
| `SSH_HOST` | Variable | ✅ | ❌ | IP адрес или домен сервера |
| `SSH_USER` | Variable | ✅ | ❌ | Пользователь SSH (обычно `root` или ваш пользователь) |
| `SSH_KNOWN_HOSTS` | Variable | ✅ | ❌ | Результат `ssh-keyscan -H your-server` |

#### Опциональные переменные

| Переменная | Значение по умолчанию | Описание |
|------------|----------------------|----------|
| `DEPLOY_PATH` | `/opt/PriceWatch` | Путь к проекту на сервере |

### 2. Настройка Container Registry

GitLab Container Registry включен по умолчанию. Убедитесь, что он доступен:

```bash
# Проверка доступности registry
docker login registry.gitlab.com
```

### 3. Создание Deploy Token (опционально)

Для production рекомендуется создать Deploy Token:

1. Перейдите в **Settings → Repository → Deploy Tokens**
2. Создайте токен с правами `read_registry`
3. Сохраните username и token
4. Добавьте в переменные окружения на сервере

## 🚀 Процесс деплоя

### Автоматический деплой

1. **Staging**: Автоматически деплоится при пуше в ветку `develop`
2. **Production**: Требует ручного подтверждения при пуше в `main` или создании тега

### Ручной деплой

#### Через GitLab UI

1. Перейдите в **CI/CD → Pipelines**
2. Выберите нужный pipeline
3. Нажмите кнопку "Play" на job `deploy:production` или `deploy:staging`

#### Через командную строку на сервере

```bash
# Переход в директорию проекта
cd /opt/PriceWatch

# Деплой production
./deploy.sh production latest

# Деплой staging
./deploy.sh staging latest

# Деплой конкретной версии
./deploy.sh production abc123def
```

## 🌍 Управление окружениями

### Настройка переменных окружения

#### Production

```bash
# Копирование шаблона
cd /opt/PriceWatch
cp deploy/env/production.env.example deploy/env/production.env

# Редактирование файла
nano deploy/env/production.env
```

**Важные параметры для изменения:**

- `DB_PASSWORD` - сильный пароль для PostgreSQL
- `JWT_SECRET` - секретный ключ для JWT (сгенерируйте: `openssl rand -base64 32`)
- `ADMIN_PASSWORD` - пароль администратора
- `SMTP_*` - настройки почты
- `TELEGRAM_BOT_TOKEN` - токен Telegram бота
- `CI_REGISTRY_PASSWORD` - Deploy Token или Personal Access Token

#### Staging

```bash
# Копирование шаблона
cp deploy/env/staging.env.example deploy/env/staging.env

# Редактирование файла
nano deploy/env/staging.env
```

### Проверка конфигурации

```bash
# Проверка синтаксиса docker-compose
docker-compose config

# Проверка переменных окружения
docker-compose config | grep -A 5 environment
```

## 💾 Резервное копирование и восстановление

### Автоматическое резервное копирование

Бэкапы создаются автоматически перед каждым деплоем и хранятся в `/opt/PriceWatch/backups/`.

### Ручное резервное копирование

```bash
cd /opt/PriceWatch
./deploy.sh backup
```

Бэкап включает:
- Дамп PostgreSQL базы данных
- Redis данные
- Docker volumes

### Восстановление из бэкапа

```bash
cd /opt/PriceWatch
./deploy.sh restore
```

Восстанавливается последний доступный бэкап.

### Очистка старых бэкапов

Бэкапы старше 7 дней удаляются автоматически. Для ручной очистки:

```bash
# Удаление бэкапов старше 30 дней
find /opt/PriceWatch/backups -type d -mtime +30 -exec rm -rf {} +
```

## ⏮ Откат версии

### Через GitLab UI

1. Перейдите в **CI/CD → Pipelines**
2. Найдите нужный pipeline
3. Нажмите "Play" на job `rollback:production`

### Через командную строку

```bash
cd /opt/PriceWatch
./deploy.sh rollback
```

Откат восстанавливает:
- Предыдущую версию базы данных
- Предыдущие Docker volumes
- Предыдущие контейнеры

## 📊 Мониторинг и логи

### Просмотр логов

```bash
# Все сервисы
docker-compose logs -f

# Конкретный сервис
docker-compose logs -f api
docker-compose logs -f web
docker-compose logs -f worker

# Последние 100 строк
docker-compose logs --tail=100 api
```

### Проверка статуса сервисов

```bash
# Статус всех контейнеров
docker-compose ps

# Проверка здоровья API
curl http://localhost:3000/api/v1/health

# Проверка использования ресурсов
docker stats
```

### Мониторинг дискового пространства

```bash
# Использование диска
df -h

# Размер Docker volumes
docker system df -v

# Очистка неиспользуемых образов
docker image prune -a
```

## 🔍 Troubleshooting

### Проблема: Pipeline падает на этапе build

**Решение:**
```bash
# Проверьте логи GitLab Runner
# Убедитесь, что Docker работает
# Проверьте доступность Container Registry
```

### Проблема: Не удается подключиться к серверу по SSH

**Решение:**
```bash
# Проверьте SSH ключ в GitLab Variables
# Проверьте SSH_KNOWN_HOSTS
# Убедитесь, что порт 22 открыт
# Проверьте права на ~/.ssh/authorized_keys (должно быть 600)
```

### Проблема: Контейнеры не запускаются

**Решение:**
```bash
# Проверьте логи
docker-compose logs

# Проверьте переменные окружения
cat deploy/env/production.env

# Проверьте доступность портов
netstat -tulpn | grep -E ':(3000|5432|6379)'

# Перезапустите сервисы
docker-compose down
docker-compose up -d
```

### Проблема: База данных не доступна

**Решение:**
```bash
# Проверьте статус PostgreSQL
docker-compose ps postgres

# Проверьте логи PostgreSQL
docker-compose logs postgres

# Проверьте подключение
docker exec -it pricewatch-postgres psql -U postgres -d pricewatch
```

### Проблема: Недостаточно места на диске

**Решение:**
```bash
# Очистка Docker
docker system prune -a --volumes

# Удаление старых бэкапов
find /opt/PriceWatch/backups -type d -mtime +7 -exec rm -rf {} +

# Очистка логов
docker-compose logs --tail=0 > /dev/null
```

## 🔒 Безопасность

### Рекомендации

1. **Никогда не коммитьте** файлы `*.env` с реальными данными
2. **Используйте сильные пароли** для всех сервисов
3. **Регулярно обновляйте** Docker образы и зависимости
4. **Настройте firewall** на сервере
5. **Используйте HTTPS** для production
6. **Ограничьте доступ** к SSH только с определенных IP

### Настройка firewall (UFW)

```bash
# Установка UFW
sudo apt install ufw

# Разрешение SSH
sudo ufw allow 22/tcp

# Разрешение HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Включение firewall
sudo ufw enable

# Проверка статуса
sudo ufw status
```

## 📚 Дополнительные ресурсы

- [GitLab CI/CD Documentation](https://docs.gitlab.com/ee/ci/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [PostgreSQL Backup Guide](https://www.postgresql.org/docs/current/backup.html)

## 🆘 Поддержка

При возникновении проблем:

1. Проверьте логи: `docker-compose logs`
2. Проверьте статус: `docker-compose ps`
3. Проверьте документацию выше
4. Создайте issue в GitLab проекте
