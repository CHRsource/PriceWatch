# Telegram Integration Task Breakdown

## 1. Infrastructure & Configuration

- [ ] Обновить `docker-compose.local.yml`/`docker-compose.yml`, добавить сервис `tg_bot`, сетевые настройки, переменные окружения.
- [ ] Обновить `tg_bot/.env.example` с параметрами: `TELEGRAM_BOT_TOKEN`, `API_BASE_URL`, `API_TOKEN`.

## 2. Backend (NestJS API)

- [ ] Добавить в `NotificationPreferences` поля: `telegram_chat_id` (unique), `telegram_link_token` (nullable).
- [ ] Реализовать эндпоинты:
  - `POST /notification/telegram/link-request` - генерирует `nanoid(32)` токен
  - `POST /notification/telegram/link` - привязка/отвязка по токену
- [ ] Добавить `TelegramService` retry (1 попытка, timeout 5 сек).
- [ ] Включить вызовы `sendPriceAlert` в логике уведомлений о снижении цены.

## 3. tg_bot (aiogram)

- [ ] Настроить long polling запуск (`dp.start_polling`).
- [ ] Реализовать обработчик `/start <token>`, парсинг аргумента, вызов API `link`.
- [ ] Добавить команду `/stop` с вызовом API `link` (unlink=true).
- [ ] Реализовать API-клиент с авторизацией `API_TOKEN`, простой retry и обработкой ошибок.
- [ ] Локализовать сообщения на русском (успех/ошибка).

## 4. Web UI

- [ ] Добавить в настройки уведомлений блок Telegram: кнопка «Подключить», отображение deep link, статус канала, кнопка «Отключить».
- [ ] Интегрировать эндпоинт `link-request` в клиентский API.
- [ ] Обработать базовые ошибки (токен не найден, сбой API).

## 5. Тестирование

- [ ] Ручной smoke test: запуск Docker Compose, проверка end-to-end (deep link → сообщение).

## 6. Документация

- [ ] Обновить README с описанием запуска и переменных окружения.
