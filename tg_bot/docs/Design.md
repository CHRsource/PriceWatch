# Telegram Integration Design (Long Polling)

## 1. Архитектурный обзор

- **tg_bot**: standalone aiogram-приложение, запускает long polling, обрабатывает deep link `/start <token>`, вызывает REST API PriceWatch.
- **API (NestJS)**: предоставляет сервис `TelegramService`, управляет токенами привязки в `notification_preferences`, сохраняет `telegram_chat_id`, отправляет уведомления.
- **База данных**: расширение `notification_preferences` полями `telegram_chat_id`, `telegram_link_token`.
- **UI (web)**: инициирует выдачу deep link, отображает статус канала и позволяет отключить уведомления.
- Взаимодействие происходит полностью внутри Docker-сети, HTTPS не требуется.

## 2. Последовательность привязки

1. Пользователь в UI нажимает «Подключить Telegram».
2. UI вызывает `POST /notification/telegram/link-request` → API генерирует токен `nanoid(32)`, сохраняет в `notification_preferences.telegram_link_token`, формирует ссылку `https://t.me/<bot>?start=<token>`.
3. UI показывает deep link пользователю.
4. Пользователь переходит по ссылке, Telegram запускает бота с командой `/start <token>`.
5. Бот парсит `token`, вызывает `POST /notification/telegram/link` с `chat_id`, `token`, `username`.
6. API валидирует токен, ставит `telegram_chat_id`, `channels.telegram = true`, очищает `telegram_link_token`.
7. Бот отправляет подтверждение о привязке.

## 3. Последовательность отвязки

- **Через UI**: Пользователь отключает в настройках → API очищает `telegram_chat_id`, `channels.telegram = false`.
- **Через бота**: пользователь отправляет `/stop` → бот вызывает `POST /notification/telegram/link` с `unlink=true`, API очищает поля, бот отвечает в чате.

## 4. API контракты

| Endpoint | Method | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| `/notification/telegram/link-request` | POST | JWT | `{}` | `{ deepLink: string }` |
| `/notification/telegram/link` | POST | API_TOKEN | `{ token, chatId, username?, unlink? }` | `{ success: bool }` |

## 5. Модель данных

### NotificationPreferences (расширение)

- `telegram_chat_id: string | null` - уникальный индекс
- `telegram_link_token: string | null` - временный токен для привязки
- `channels.telegram: boolean`

## 6. Обработка ошибок

- Telegram API: один retry при сетевой ошибке (timeout 5 сек).
- API возвращает коды:
  - `404` — токен не найден.
  - `409` — чат уже привязан.
- Бот отправляет простое сообщение об ошибке пользователю.

## 7. Рассылка уведомлений

- Worker/API вызывают `NotificationService.notifyPriceDrop`, который:
  1. Загружает пользователей с `channels.telegram = true`.
  2. Для каждого вызывает `telegramService.sendPriceAlert`.
  3. Ошибки логирует в console.

## 8. Деплой и конфигурация

- `docker-compose.local.yml`: сервисы `api`, `tg_bot`, БД.
- tg_bot использует `.env` с параметрами: `TELEGRAM_BOT_TOKEN`, `API_BASE_URL`, `API_TOKEN`.
- Локальный запуск: `docker compose up api tg_bot`.

## 9. Логирование

- tg_bot: `console.log` для привязки/отвязки и ошибок Telegram.
- API: базовые логи операций привязки и отправки уведомлений.
