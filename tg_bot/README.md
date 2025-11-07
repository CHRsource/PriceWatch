# PriceWatch Telegram Bot

Небольшой воркер на базе [aiogram 3](https://docs.aiogram.dev) для привязки Telegram-уведомлений к аккаунту PriceWatch.

## Возможности

- Обработка deep-link (`https://t.me/<bot>?start=<token>`) и автоматическая передача токена в API.
- Ручная привязка через команду `/link <код>`.
- Базовые команды `/start` и `/help`.

## Переменные окружения

Заполните `.env` (см. `.env.example`):

- `TELEGRAM_BOT_TOKEN` — токен бота от @BotFather.
- `API_BASE_URL` — URL API (например, `http://api:3000/api/v1`).
- `API_BOT_TOKEN` — необязательно, Bearer-токен для авторизации запросов в API.
- `LOG_LEVEL` — уровень логирования (по умолчанию `INFO`).

## Локальный запуск

```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env && nano .env
python -m src.main
```

## Docker

Образ собирается Dockerfile в этой папке. Для запуска через docker-compose предусмотрены сервисы `tg_bot` (prod) и `tg_bot` в `docker-compose.local.yml` для разработки.
