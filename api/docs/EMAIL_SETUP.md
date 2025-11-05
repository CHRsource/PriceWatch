# Настройка Email уведомлений (Gmail)

Это руководство поможет настроить отправку email уведомлений через Gmail для тестирования.

## Шаг 1: Создание App Password в Gmail

Gmail требует использования **App Password** (пароль приложения) вместо обычного пароля для повышения безопасности.

### Инструкция:

1. **Включите двухфакторную аутентификацию** (если еще не включена):
   - Перейдите на https://myaccount.google.com/security
   - Найдите раздел "2-Step Verification"
   - Следуйте инструкциям для включения

2. **Создайте App Password**:
   - Перейдите на https://myaccount.google.com/apppasswords
   - Выберите "Mail" в качестве приложения
   - Выберите "Other (Custom name)" в качестве устройства
   - Введите название, например: "PriceWatch API"
   - Нажмите "Generate"
   - **Скопируйте сгенерированный пароль** (16 символов без пробелов)

## Шаг 2: Настройка .env файла

Создайте файл `api/.env` (если его нет) и добавьте следующие настройки:

```env
# Email настройки для Gmail
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=abcd efgh ijkl mnop  # App Password из шага 1
SMTP_FROM=PriceWatch <your-email@gmail.com>
```

**Замените:**
- `your-email@gmail.com` - на ваш Gmail адрес
- `abcd efgh ijkl mnop` - на App Password из шага 1

## Шаг 3: Тестирование

### Запустите API:

```bash
cd api
npm run start:dev
```

### Зарегистрируйте пользователя:

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!",
    "timezone": "Europe/Moscow"
  }'
```

### Войдите в систему:

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!"
  }'
```

Сохраните полученный `access_token`.

### Отправьте тестовое уведомление:

```bash
curl -X POST http://localhost:3000/api/v1/notifications/test \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Результат:** На email пользователя (`test@example.com`) должно прийти тестовое письмо от PriceWatch.

### Проверьте верификацию email:

```bash
curl -X POST http://localhost:3000/api/v1/notifications/email/verify \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com"
  }'
```

**Результат:** На email придет письмо с 6-значным кодом подтверждения.

## Возможные проблемы

### Ошибка: "Invalid login: 535-5.7.8 Username and Password not accepted"

**Решение:**
- Убедитесь, что используете App Password, а не обычный пароль
- Проверьте, что двухфакторная аутентификация включена
- Попробуйте создать новый App Password

### Ошибка: "Connection timeout"

**Решение:**
- Проверьте интернет-соединение
- Убедитесь, что порт 587 не заблокирован файрволом
- Попробуйте использовать порт 465 с `SMTP_PORT=465`

### Письма не приходят

**Решение:**
- Проверьте папку "Спам"
- Проверьте логи API на наличие ошибок
- Убедитесь, что `SMTP_FROM` совпадает с `SMTP_USER`

## Альтернативные SMTP сервисы

Если Gmail не подходит, можно использовать:

### Mailgun (рекомендуется для production)

```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=postmaster@your-domain.mailgun.org
SMTP_PASSWORD=your-mailgun-password
SMTP_FROM=PriceWatch <noreply@your-domain.com>
```

### SendGrid

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=your-sendgrid-api-key
SMTP_FROM=PriceWatch <noreply@your-domain.com>
```

### Yandex Mail

```env
SMTP_HOST=smtp.yandex.ru
SMTP_PORT=465
SMTP_USER=your-email@yandex.ru
SMTP_PASSWORD=your-password
SMTP_FROM=PriceWatch <your-email@yandex.ru>
```

## Проверка через Swagger UI

1. Откройте http://localhost:3000/api/docs
2. Авторизуйтесь через кнопку "Authorize" (используйте access_token)
3. Найдите раздел "Notifications"
4. Попробуйте эндпоинт `POST /notifications/test`

## Логи

Для отладки проверяйте логи API:

```bash
# В консоли где запущен npm run start:dev
# Вы увидите:
[EmailService] Email service initialized with SMTP host: smtp.gmail.com
[EmailService] Email sent to test@example.com: <message-id>
```

## Безопасность

⚠️ **Важно:**
- Никогда не коммитьте файл `.env` в Git
- Используйте App Password, а не обычный пароль
- В production используйте профессиональные SMTP сервисы (Mailgun, SendGrid)
- Ограничьте доступ к App Password

## Дополнительная информация

- [Gmail App Passwords](https://support.google.com/accounts/answer/185833)
- [Nodemailer Gmail Setup](https://nodemailer.com/usage/using-gmail/)
- [SMTP Ports Explained](https://www.mailgun.com/blog/which-smtp-port-understanding-ports-25-465-587/)
