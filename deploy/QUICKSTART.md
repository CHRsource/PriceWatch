# 🚀 Быстрый старт CI/CD для PriceWatch

Краткое руководство по настройке CI/CD за 15 минут.

## ✅ Чеклист подготовки

- [ ] Сервер с Ubuntu 20.04+ и Docker
- [ ] GitLab проект с правами администратора
- [ ] SSH доступ к серверу
- [ ] 15 минут свободного времени

## 📝 Шаг 1: Подготовка сервера (5 минут)

### Подключитесь к серверу

```bash
ssh user@your-server-ip
```

### Установите Docker

```bash
# Быстрая установка Docker
curl -fsSL https://get.docker.com | sh

# Добавьте пользователя в группу docker
sudo usermod -aG docker $USER

# Перелогиньтесь для применения изменений
exit
ssh user@your-server-ip
```

### Создайте директорию проекта

```bash
# Создание директории
sudo mkdir -p /opt/PriceWatch
sudo chown $USER:$USER /opt/PriceWatch

# Переход в директорию
cd /opt/PriceWatch

# Создание структуры
mkdir -p backups deploy/env deploy/scripts
```

## 🔑 Шаг 2: Настройка SSH (3 минуты)

### Создайте SSH ключ для CI/CD

```bash
# Генерация ключа
ssh-keygen -t ed25519 -C "gitlab-ci" -f ~/.ssh/gitlab_deploy -N ""

# Добавление в authorized_keys
cat ~/.ssh/gitlab_deploy.pub >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys

# Сохраните приватный ключ (понадобится для GitLab)
cat ~/.ssh/gitlab_deploy
```

**⚠️ ВАЖНО:** Скопируйте весь вывод команды `cat ~/.ssh/gitlab_deploy` - это понадобится в следующем шаге!

### Получите SSH fingerprint

```bash
# Замените your-server-ip на реальный IP или домен
ssh-keyscan -H your-server-ip
```

**⚠️ ВАЖНО:** Скопируйте вывод этой команды - это тоже понадобится для GitLab!

## 🔧 Шаг 3: Настройка GitLab (5 минут)

### Откройте настройки CI/CD

1. Откройте ваш проект в GitLab
2. Перейдите в **Settings → CI/CD**
3. Разверните секцию **Variables**

### Добавьте переменные

Нажмите **Add variable** для каждой переменной:

#### 1. SSH_PRIVATE_KEY
- **Key:** `SSH_PRIVATE_KEY`
- **Value:** Вставьте содержимое из `cat ~/.ssh/gitlab_deploy`
- **Type:** Variable
- **Flags:** ✅ Protect variable, ✅ Mask variable

#### 2. SSH_HOST
- **Key:** `SSH_HOST`
- **Value:** IP адрес или домен вашего сервера (например: `192.168.1.100`)
- **Type:** Variable
- **Flags:** ✅ Protect variable

#### 3. SSH_USER
- **Key:** `SSH_USER`
- **Value:** Имя пользователя на сервере (например: `root` или `ubuntu`)
- **Type:** Variable
- **Flags:** ✅ Protect variable

#### 4. SSH_KNOWN_HOSTS
- **Key:** `SSH_KNOWN_HOSTS`
- **Value:** Вставьте результат `ssh-keyscan -H your-server-ip`
- **Type:** Variable
- **Flags:** ✅ Protect variable

### Сохраните переменные

Нажмите **Add variable** для каждой переменной.

## 🎯 Шаг 4: Настройка окружения на сервере (2 минуты)

### Создайте файл с переменными окружения

```bash
# На сервере
cd /opt/PriceWatch

# Скопируйте шаблон (будет доступен после первого деплоя)
# А пока создайте файл вручную:
nano deploy/env/production.env
```

### Минимальная конфигурация

Вставьте в файл:

```bash
# Docker Registry
CI_REGISTRY=registry.gitlab.com
CI_REGISTRY_USER=gitlab-ci-token
CI_REGISTRY_PASSWORD=your-gitlab-token
CI_REGISTRY_IMAGE=registry.gitlab.com/qwinty/pricewatch

# Database
DB_PASSWORD=CHANGE_ME_STRONG_PASSWORD
POSTGRES_PASSWORD=CHANGE_ME_STRONG_PASSWORD

# JWT
JWT_SECRET=CHANGE_ME_STRONG_SECRET

# Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=CHANGE_ME_ADMIN_PASSWORD
```

**⚠️ ВАЖНО:** Замените все `CHANGE_ME_*` на реальные значения!

### Генерация секретов

```bash
# Генерация сильного пароля для БД
openssl rand -base64 32

# Генерация JWT секрета
openssl rand -base64 32
```

Сохраните файл: `Ctrl+X`, затем `Y`, затем `Enter`

## 🚀 Шаг 5: Первый деплой!

### Запустите pipeline в GitLab

1. Сделайте коммит в ветку `main`:
   ```bash
   git add .
   git commit -m "Add CI/CD configuration"
   git push origin main
   ```

2. Откройте **CI/CD → Pipelines** в GitLab

3. Дождитесь завершения этапов **build** и **test**

4. Нажмите кнопку **Play** (▶️) на job `deploy:production`

5. Подтвердите деплой

### Проверьте результат

```bash
# На сервере проверьте статус
cd /opt/PriceWatch
docker-compose ps

# Проверьте логи
docker-compose logs -f api

# Проверьте API
curl http://localhost:3000/api/v1/health
```

## ✅ Готово!

Ваш CI/CD настроен! Теперь при каждом пуше в `main`:

1. ✅ Собираются Docker образы
2. ✅ Запускаются тесты
3. ✅ Деплой доступен по кнопке

## 📚 Что дальше?

### Настройка HTTPS

```bash
# Установите Nginx и Certbot
sudo apt install nginx certbot python3-certbot-nginx

# Получите SSL сертификат
sudo certbot --nginx -d your-domain.com
```

### Настройка мониторинга

```bash
# Просмотр логов
docker-compose logs -f

# Мониторинг ресурсов
docker stats

# Проверка здоровья
curl http://localhost:3000/api/v1/health
```

### Настройка бэкапов

Бэкапы создаются автоматически перед каждым деплоем в `/opt/PriceWatch/backups/`

```bash
# Ручное создание бэкапа
cd /opt/PriceWatch
./deploy.sh backup

# Восстановление из бэкапа
./deploy.sh restore
```

## 🆘 Проблемы?

### Pipeline падает на build

```bash
# Проверьте, что Container Registry доступен
docker login registry.gitlab.com
```

### Не могу подключиться к серверу

```bash
# Проверьте SSH подключение
ssh -i ~/.ssh/gitlab_deploy user@your-server-ip

# Проверьте права на ключ
chmod 600 ~/.ssh/gitlab_deploy
```

### Контейнеры не запускаются

```bash
# Проверьте логи
docker-compose logs

# Проверьте переменные окружения
cat deploy/env/production.env

# Перезапустите
docker-compose down
docker-compose up -d
```

## 📖 Полная документация

Для детальной информации смотрите [deploy/README.md](./README.md)

## 🎉 Поздравляем!

Вы успешно настроили CI/CD для PriceWatch! 🚀
