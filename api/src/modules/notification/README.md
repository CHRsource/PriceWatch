# Notification Module

Модуль уведомлений для PriceWatch API с поддержкой Email (SMTP) и Telegram.

## Возможности

- ✅ Отправка уведомлений через Email (SMTP)
- ✅ Отправка уведомлений через Telegram Bot API
- ✅ Управление настройками уведомлений
- ✅ Верификация email адреса
- ✅ Тестовые уведомления
- ✅ История отправленных уведомлений
- ✅ Тихие часы (quiet hours)
- ✅ Anti-jitter защита от спама

## Структура

```
notification/
├── notification.module.ts          # Модуль
├── notification.controller.ts      # API эндпоинты
├── notification.service.ts         # Бизнес-логика
├── entities/
│   ├── notification.entity.ts              # Сущность уведомления
│   └── notification-preferences.entity.ts  # Настройки пользователя
├── dto/
│   ├── notification-preferences.dto.ts     # Схема настроек
│   ├── update-preferences.dto.ts           # Обновление настроек
│   ├── verify-email.dto.ts                 # Запрос верификации
│   └── confirm-email.dto.ts                # Подтверждение кода
└── services/
    ├── email.service.ts            # SMTP отправка
    └── telegram.service.ts         # Telegram Bot API
```

## API Эндпоинты

### GET `/notifications`
Получить список уведомлений с фильтрами.

**Query параметры:**
- `status` - фильтр по статусу (sent, failed, pending)
- `channel` - фильтр по каналу (email, telegram)
- `watch_item_id` - фильтр по ID наблюдения
- `limit` - количество записей (по умолчанию 20)
- `offset` - смещение для пагинации

**Пример:**
```bash
curl -X GET "http://localhost:3000/api/v1/notifications?status=sent&limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### GET `/notifications/prefs`
Получить настройки уведомлений пользователя.

**Ответ:**
```json
{
  "channels": {
    "email": true,
    "telegram": false
  },
  "quiet_hours": {
    "from": "22:00",
    "to": "08:00"
  },
  "anti_jitter": {
    "min_change_percent": 3,
    "min_interval_hours": 6
  }
}
```

### PATCH `/notifications/prefs`
Обновить настройки уведомлений.

**Тело запроса:**
```json
{
  "channels": {
    "email": true,
    "telegram": true
  },
  "quiet_hours": {
    "from": "23:00",
    "to": "07:00"
  },
  "anti_jitter": {
    "min_change_percent": 5,
    "min_interval_hours": 12
  }
}
```

### POST `/notifications/test`
Отправить тестовое уведомление по всем включенным каналам.

**Ответ (202):**
```json
{
  "message": "Test notifications sent",
  "channels": ["email"]
}
```

### POST `/notifications/email/verify`
Отправить код подтверждения на email.

**Тело запроса:**
```json
{
  "email": "user@example.com"
}
```

**Ответ (204):** Код отправлен на email.

### POST `/notifications/email/confirm`
Подтвердить email кодом из письма.

**Тело запроса:**
```json
{
  "email": "user@example.com",
  "code": "123456"
}
```

**Ответ (204):** Email подтвержден.

## Настройка

### Email (SMTP)

Добавьте в `.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=PriceWatch <your-email@gmail.com>
```

**Для Gmail:**
1. Включите двухфакторную аутентификацию
2. Создайте App Password: https://myaccount.google.com/apppasswords
3. Используйте App Password в `SMTP_PASSWORD`

Подробная инструкция: [`/api/docs/EMAIL_SETUP.md`](../../docs/EMAIL_SETUP.md)

### Telegram

1. Создайте бота через @BotFather
2. Получите токен
3. Добавьте в `.env`:

```env
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz
TELEGRAM_WEBHOOK_URL=https://your-domain.com/api/v1/integrations/telegram/webhook
```

## Использование в коде

### Отправка email уведомления

```typescript
import { EmailService } from './services/email.service';

// В вашем сервисе
constructor(private readonly emailService: EmailService) {}

async sendPriceAlert() {
  await this.emailService.sendPriceAlert(
    'user@example.com',
    'Xiaomi 13T',
    'https://ozon.ru/product/123',
    { value: 31990, currency: 'RUB' },
    { value: 27990, currency: 'RUB' }
  );
}
```

### Отправка Telegram уведомления

```typescript
import { TelegramService } from './services/telegram.service';

// В вашем сервисе
constructor(private readonly telegramService: TelegramService) {}

async sendPriceAlert() {
  await this.telegramService.sendPriceAlert(
    '123456789', // chat_id
    'Xiaomi 13T',
    'https://ozon.ru/product/123',
    { value: 31990, currency: 'RUB' },
    { value: 27990, currency: 'RUB' }
  );
}
```

## Тестирование

### Через Swagger UI

1. Запустите API: `npm run start:dev`
2. Откройте http://localhost:3000/api/docs
3. Авторизуйтесь (кнопка "Authorize")
4. Найдите раздел "Notifications"
5. Попробуйте `POST /notifications/test`

### Через curl

```bash
# Получить токен
TOKEN=$(curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!"}' \
  | jq -r '.access_token')

# Отправить тестовое уведомление
curl -X POST http://localhost:3000/api/v1/notifications/test \
  -H "Authorization: Bearer $TOKEN"

# Проверить настройки
curl -X GET http://localhost:3000/api/v1/notifications/prefs \
  -H "Authorization: Bearer $TOKEN"
```

## Логи

При запуске вы увидите:

```
[EmailService] Email service initialized with SMTP host: smtp.gmail.com
[TelegramService] Telegram service initialized
[EmailService] Email sent to user@example.com: <message-id>
[TelegramService] Telegram message sent to chat 123456789
```

## Troubleshooting

### Email не отправляются

1. Проверьте настройки SMTP в `.env`
2. Для Gmail используйте App Password, не обычный пароль
3. Проверьте логи на наличие ошибок
4. Проверьте папку "Спам"

### Telegram не работает

1. Проверьте `TELEGRAM_BOT_TOKEN` в `.env`
2. Убедитесь, что бот создан через @BotFather
3. Проверьте, что у пользователя есть `telegram_chat_id` в preferences
4. Проверьте логи на наличие ошибок

## Безопасность

⚠️ **Важно:**
- Никогда не коммитьте `.env` файл
- Используйте App Password для Gmail
- Храните SMTP пароли в безопасности
- Ограничьте доступ к Telegram Bot Token

## Дополнительная информация

- [Nodemailer Documentation](https://nodemailer.com/)
- [Telegram Bot API](https://core.telegram.org/bots/api)
- [Gmail App Passwords](https://support.google.com/accounts/answer/185833)
