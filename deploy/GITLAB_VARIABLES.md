# GitLab CI/CD Variables Configuration

Список переменных, которые нужно добавить в GitLab: **Settings → CI/CD → Variables**

## 🔑 Обязательные переменные для CI/CD

### SSH доступ к серверу

| Переменная | Тип | Защищена | Маскирована | Описание |
|------------|-----|----------|-------------|----------|
| `SSH_PRIVATE_KEY` | Variable | ✅ | ✅ | Приватный SSH ключ для доступа к серверу |
| `SSH_HOST` | Variable | ✅ | ❌ | IP адрес или домен сервера (например: `192.168.1.100`) |
| `SSH_USER` | Variable | ✅ | ❌ | Пользователь SSH (например: `root` или `ubuntu`) |
| `SSH_KNOWN_HOSTS` | Variable | ✅ | ❌ | SSH fingerprint сервера (результат `ssh-keyscan -H your-server`) |

**Примечание:** Docker Registry переменные НЕ нужны, так как сборка происходит на сервере через `git pull` + `docker-compose build`.

## 📝 Как получить значения

### SSH_PRIVATE_KEY

На сервере выполните:

```bash
# Генерация SSH ключа
ssh-keygen -t ed25519 -C "gitlab-ci" -f ~/.ssh/gitlab_deploy -N ""

# Добавление публичного ключа в authorized_keys
cat ~/.ssh/gitlab_deploy.pub >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys

# Вывод приватного ключа (скопируйте весь вывод)
cat ~/.ssh/gitlab_deploy
```

Скопируйте **весь вывод** команды `cat ~/.ssh/gitlab_deploy` включая строки:
```
-----BEGIN OPENSSH PRIVATE KEY-----
...
-----END OPENSSH PRIVATE KEY-----
```

### SSH_HOST

IP адрес или домен вашего сервера:
```bash
# Узнать IP сервера
curl ifconfig.me
```

Примеры:
- `192.168.1.100`
- `server.example.com`

### SSH_USER

Имя пользователя на сервере:
- `root`
- `ubuntu`
- `deploy`
- и т.д.

### SSH_KNOWN_HOSTS

На **локальной машине** выполните:

```bash
# Замените your-server-ip на реальный IP или домен
ssh-keyscan -H your-server-ip
```

Скопируйте весь вывод команды.

### CI_REGISTRY_PASSWORD (Deploy Token)

#### Вариант 1: Deploy Token (рекомендуется)

1. В GitLab перейдите в **Settings → Repository → Deploy Tokens**
2. Создайте новый токен:
   - **Name:** `deploy-token`
   - **Scopes:** ✅ `read_registry`
3. Скопируйте сгенерированный токен
4. Используйте его как `CI_REGISTRY_PASSWORD`

#### Вариант 2: Personal Access Token

1. В GitLab перейдите в **User Settings → Access Tokens**
2. Создайте новый токен:
   - **Name:** `ci-cd-token`
   - **Scopes:** ✅ `read_registry`, ✅ `write_registry`
3. Скопируйте сгенерированный токен
4. Используйте его как `CI_REGISTRY_PASSWORD`

### CI_REGISTRY_IMAGE

Формат: `registry.gitlab.com/username/project-name`

Пример для проекта `https://gitlab.com/Qwinty/PriceWatch`:
```
registry.gitlab.com/qwinty/pricewatch
```

## ⚙️ Переменные приложения (.env файлы)

**ВАЖНО:** Все переменные приложения (база данных, SMTP, JWT и т.д.) НЕ добавляются в GitLab Variables!

Они хранятся в файле `/opt/PriceWatch/api/.env` на сервере.

### Создание .env файла на сервере

```bash
# На сервере
cd /opt/PriceWatch
cp api/.env.example api/.env
nano api/.env
```

Отредактируйте файл, заполнив все необходимые переменные:
- `DB_PASSWORD`
- `JWT_SECRET`
- `ADMIN_PASSWORD`
- `SMTP_*`
- `TELEGRAM_BOT_TOKEN`
- и другие

## ✅ Проверка конфигурации

После добавления всех переменных в GitLab:

1. Перейдите в **CI/CD → Pipelines**
2. Запустите новый pipeline
3. Проверьте, что все этапы проходят успешно

## 🔒 Безопасность

- ✅ Все чувствительные переменные помечены как **Protected** и **Masked**
- ✅ SSH ключи никогда не коммитятся в репозиторий
- ✅ .env файлы исключены из Git через .gitignore
- ✅ Deploy Token имеет минимальные необходимые права
- ✅ Переменные приложения хранятся только на сервере

## 📚 Дополнительная информация

- [GitLab CI/CD Variables Documentation](https://docs.gitlab.com/ee/ci/variables/)
- [Deploy Tokens Documentation](https://docs.gitlab.com/ee/user/project/deploy_tokens/)
- [SSH Keys Documentation](https://docs.gitlab.com/ee/user/ssh.html)
