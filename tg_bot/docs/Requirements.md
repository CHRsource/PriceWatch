# Telegram Integration Requirements (Long Polling Scenario)

## 1. Context

- Цель: обеспечить доставку уведомлений PriceWatch в Telegram с использованием standalone бота на aiogram (long polling), без публичного webhook.
- Окружение: локальная разработка, запуск через Docker Compose.
- Коммуникация: бот общается с основным API через защищенные REST эндпоинты.

## 2. Функциональные требования

1. Пользователь может инициировать подключение Telegram в веб-интерфейсе и получить уникальный deep link вида `https://t.me/<bot>?start=<token>`.
2. Бот обрабатывает команду `/start <token>` (deep link) и связывает Telegram-аккаунт с пользователем через API.
3. При успешной привязке backend сохраняет `telegram_chat_id`, включает канал (`channels.telegram = true`), очищает токен.
4. Бот отправляет пользователю подтверждение о привязке.
5. Пользователь может отключить Telegram-уведомления из UI или командой `/stop`/`/unlink` в боте; система очищает `telegram_chat_id` и сбрасывает флаги канала.
6. При фактическом снижении цены сервис уведомлений вызывает `TelegramService.sendPriceAlert` для всех подтвердивших пользователей.
7. Требуется локализация сообщений бота на русском языке.

## 3. Нефункциональные требования

- **Надёжность:** вызовы Telegram API повторяются 1 раз при сбое (timeout 5 сек).
- **Безопасность:**
  - Эндпоинты `/notification/telegram/*` защищены сервисным токеном (`API_TOKEN`).
  - Deep link токен генерируется через `nanoid(32)`, хранится в `notification_preferences.telegram_link_token`.
  - `telegram_chat_id` уникален.
- **Совместимость:** Бот использует aiogram v3, `python>=3.11`.

## 4. Ограничения

- Один Telegram-аккаунт можно привязать только к одному профилю PriceWatch.
- Интеграция рассчитана на локальный запуск с long polling.

## 5. Зависимости и интеграции

- Telegram Bot API: методы `sendMessage`, `getUpdates`.
- Внутренний API PriceWatch: эндпоинты `link-request`, `link`.
- БД API: таблица `notification_preferences` с новыми полями `telegram_chat_id`, `telegram_link_token`.

## 6. Критерии приемки

1. Пользователь проходит полный сценарий подключения через UI → Telegram → подтверждение в БД.
2. Команда `/stop` удаляет привязку.
3. Снижение цены приводит к отправке Telegram-уведомления.
4. Docker Compose запускает API + tg_bot, бот работает через long polling.
