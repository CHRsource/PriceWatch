# SSE Authentication Setup - Summary

## ✅ Выполнено

Бэкенд настроен для работы с SSE (Server-Sent Events) с поддержкой безопасной cookie-based аутентификации.

## 🎯 Решение: Cookie-based Authentication (Рекомендуется)

**Выбран гибридный подход** с приоритетом на cookie-based auth:

1. **Cookie auth** (Priority 1) - РЕКОМЕНДУЕТСЯ для production
2. **Query parameter** (Priority 2) - Fallback для обратной совместимости
3. **Authorization header** (Priority 3) - Стандартный JWT

## 📁 Созданные/Обновленные файлы

### 1. SSE Auth Guard

**Файл:** `api/src/modules/job/guards/sse-auth.guard.ts` ✨ NEW

Универсальный guard для SSE, поддерживающий 3 метода аутентификации.

### 2. Auth Controller

**Файл:** `api/src/modules/auth/auth.controller.ts` ✏️ UPDATED

Обновлено:

- Login endpoint с параметром `?use_cookies=true`
- Logout endpoint с очисткой cookies
- Установка httpOnly cookies

### 3. Job Events Controller  

**Файл:** `api/src/modules/job/job-events.controller.ts` ✏️ UPDATED

Обновлено:

- Использует `SseAuthGuard` вместо `JwtAuthGuard`
- Добавлена фильтрация по `userId` для безопасности
- Обновлен интерфейс `JobEvent` с полем `userId`

### 4. Main Configuration

**Файл:** `api/src/main.ts` ✏️ UPDATED

Добавлено:

- Cookie-parser middleware
- CORS с `credentials: true`

### 5. Dependencies

**Файл:** `api/package.json` ✏️ UPDATED

Установлены:

- `cookie-parser` - парсинг cookies
- `@types/cookie-parser` - типы TypeScript

## 📚 Документация

### 1. Backend Documentation

**Файл:** `api/docs/SSE_AUTHENTICATION.md` ✨ NEW

Полная документация по:

- Сравнение методов аутентификации
- Архитектура решения
- API endpoints
- Настройка и конфигурация
- Безопасность
- Тестирование
- Troubleshooting

### 2. Frontend Guide

**Файл:** `web/docs/SSE_COOKIE_AUTH_GUIDE.md` ✨ NEW

Руководство для фронтенд разработчиков:

- Миграция на cookie auth
- Обновление кода
- Тестирование
- Troubleshooting

## 🔒 Безопасность

### Реализованные меры

1. **HttpOnly Cookies**
   - Защита от XSS атак
   - Токены недоступны JavaScript

2. **Secure Flag** (production)
   - Только HTTPS в production

3. **SameSite: lax**
   - Защита от CSRF

4. **User Filtering**
   - События фильтруются по userId
   - Каждый пользователь видит только свои данные

5. **Token Expiration**
   - Access token: 1 час
   - Refresh token: 7 дней

## 🚀 Использование

### Backend

#### 1. Login с установкой cookies

```bash
POST /api/v1/auth/login?use_cookies=true
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password"
}
```

#### 2. SSE Connection

**С cookies (рекомендуется):**

```bash
GET /api/v1/job-events/stream
Cookie: access_token=...
```

**С query параметром (fallback):**

```bash
GET /api/v1/job-events/stream?token=eyJhbGc...
```

### Frontend

#### 1. Login

```typescript
const response = await fetch(`${API_URL}/auth/login?use_cookies=true`, {
  method: 'POST',
  credentials: 'include', // ВАЖНО
  body: JSON.stringify({ email, password }),
});
```

#### 2. SSE

```typescript
const eventSource = new EventSource(`${API_URL}/job-events/stream`, {
  withCredentials: true, // ВАЖНО
});
```

## ⚙️ Конфигурация

### Environment Variables

```env
# Backend
CORS_ORIGIN=http://localhost:5173
NODE_ENV=production
JWT_SECRET=your-secret-key

# Frontend  
VITE_API_URL=http://localhost:3000/api/v1
VITE_ENABLE_SSE=true
```

### CORS Setup

```typescript
app.enableCors({
  origin: process.env.CORS_ORIGIN || "http://localhost:5173",
  credentials: true, // ОБЯЗАТЕЛЬНО для cookies
});
```

## 🧪 Тестирование

### 1. Тест Login с cookies

```bash
curl -X POST "http://localhost:3000/api/v1/auth/login?use_cookies=true" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password"}' \
  -c cookies.txt -v
```

### 2. Тест SSE с cookies

```bash
curl -N http://localhost:3000/api/v1/job-events/stream -b cookies.txt
```

### 3. Тест SSE с query параметром

```bash
curl -N "http://localhost:3000/api/v1/job-events/stream?token=YOUR_TOKEN"
```

## 📊 Сравнение методов

| Критерий | Cookie Auth | Query Param | Authorization Header |
|----------|-------------|-------------|---------------------|
| Безопасность URL | ✅ Отлично | ❌ Плохо | ✅ Хорошо |
| XSS защита | ✅ HttpOnly | ❌ Нет | ⚠️ Средне |
| Поддержка SSE | ✅ Нативная | ✅ Работает | ❌ Не поддерживается |
| Простота | ⚠️ Средне | ✅ Просто | ✅ Стандарт |
| Production Ready | ✅ Да | ❌ Нет | ⚠️ Не для SSE |

**Вывод:** Cookie auth - лучший выбор для SSE в production.

## 🔄 Следующие шаги

### Обязательно

1. ✅ Обновить фронтенд для использования cookie auth
2. ✅ Настроить CORS с конкретным origin
3. ✅ Протестировать SSE соединение
4. ✅ Проверить фильтрацию по userId

### Рекомендуется

1. ⏳ Добавить rate limiting для SSE endpoint
2. ⏳ Настроить мониторинг активных SSE соединений
3. ⏳ Добавить логирование SSE событий
4. ⏳ Настроить health check для SSE

### Production Checklist

- [ ] HTTPS включен
- [ ] CORS настроен с конкретным origin
- [ ] Cookie Secure flag включен
- [ ] Rate limiting настроен
- [ ] Мониторинг настроен
- [ ] Логирование настроено
- [ ] Load testing выполнен

## 📖 Документация

- [Backend SSE Authentication](./SSE_AUTHENTICATION.md) - Полная документация
- [Frontend Cookie Auth Guide](../../web/docs/SSE_COOKIE_AUTH_GUIDE.md) - Frontend гайд
- [API Swagger](http://localhost:3000/api/docs) - API документация

## 🆘 Troubleshooting

### Проблема: CORS ошибка

**Решение:** Установите конкретный origin в CORS, не `*`

### Проблема: Cookies не устанавливаются

**Решение:**

1. Проверьте `credentials: 'include'` в fetch
2. Проверьте `use_cookies=true` в login URL

### Проблема: SSE не получает события

**Решение:**

1. Проверьте `withCredentials: true` в EventSource
2. Проверьте cookies в DevTools
3. Проверьте фильтрацию по userId

## 📞 Контакты

При возникновении вопросов обращайтесь к:

- Backend документации: `api/docs/SSE_AUTHENTICATION.md`
- Frontend гайду: `web/docs/SSE_COOKIE_AUTH_GUIDE.md`

---

**Статус:** ✅ Backend полностью настроен и готов к использованию

**Дата:** 2025-01-06

**Версия:** 1.0.0
