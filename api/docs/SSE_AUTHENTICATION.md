# SSE Authentication Setup

## Выбор решения: Cookie-based Authentication (рекомендуется)

Для Server-Sent Events (SSE) реализован **гибридный подход** с приоритетом на cookie-based authentication:

### ✅ Cookie-based Auth (Приоритет 1 - РЕКОМЕНДУЕТСЯ)

**Преимущества:**

- 🔒 Токен не виден в URL (не попадает в логи)
- 🛡️ HttpOnly cookies защищены от XSS атак
- 🚀 Автоматически отправляются браузером с SSE запросами
- ✅ Production-ready решение

**Недостатки:**

- Требует дополнительной настройки CORS
- Немного сложнее в первоначальной настройке

### ⚠️ Query Parameter Auth (Приоритет 2 - Fallback)

**Преимущества:**

- ⚡ Быстрая реализация
- 🔧 Простая настройка

**Недостатки:**

- ❌ Токен виден в URL
- ❌ Попадает в логи сервера и прокси
- ❌ Может быть украден через browser history
- ❌ НЕ рекомендуется для production

## Реализованные компоненты

### 1. SSE Auth Guard

**Файл:** `api/src/modules/job/guards/sse-auth.guard.ts`

Поддерживает три метода аутентификации с приоритетом:

1. **Cookie** (рекомендуется) - `access_token` cookie
2. **Query параметр** (fallback) - `?token=...`
3. **Authorization header** (стандарт) - `Bearer ...`

```typescript
@Injectable()
export class SseAuthGuard extends AuthGuard("jwt") {
  getRequest(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();

    // Priority 1: Check for token in cookies (RECOMMENDED)
    if (request.cookies?.access_token) {
      request.headers.authorization = `Bearer ${request.cookies.access_token}`;
    }
    // Priority 2: Check for token in query parameter (fallback)
    else if (request.query?.token) {
      request.headers.authorization = `Bearer ${request.query.token}`;
    }
    // Priority 3: Use standard Authorization header (default)
    
    return request;
  }
}
```

### 2. Auth Controller Updates

**Файл:** `api/src/modules/auth/auth.controller.ts`

#### Login с поддержкой cookies

```typescript
POST /api/v1/auth/login?use_cookies=true
```

**Query параметр:**

- `use_cookies=true` - устанавливает токены в httpOnly cookies

**Пример запроса:**

```bash
curl -X POST http://localhost:3000/api/v1/auth/login?use_cookies=true \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }' \
  -c cookies.txt
```

**Устанавливаемые cookies:**

- `access_token` - JWT токен (1 час, httpOnly)
- `refresh_token` - Refresh токен (7 дней, httpOnly)

#### Logout с очисткой cookies

```typescript
POST /api/v1/auth/logout
```

Автоматически очищает оба cookie при выходе.

### 3. Job Events Controller

**Файл:** `api/src/modules/job/job-events.controller.ts`

Обновлен для использования `SseAuthGuard` и добавлена фильтрация по userId:

```typescript
@UseGuards(SseAuthGuard)
@Sse("stream")
streamEvents(@Request() req: any, @Query("watchItemId") watchItemId?: string) {
  const userId = req.user?.userId;
  
  return this.events$.pipe(
    // Filter by userId for security
    filter((event) => event.userId === userId),
    // Filter by watchItemId if specified
    filter((event) => !watchItemId || event.watchItemId === watchItemId),
    map((event) => ({ data: event })),
  );
}
```

### 4. Main.ts Configuration

**Файл:** `api/src/main.ts`

Добавлен cookie-parser middleware:

```typescript
import * as cookieParser from "cookie-parser";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Cookie parser middleware
  app.use(cookieParser());
  
  // CORS with credentials
  app.enableCors({
    origin: process.env.CORS_ORIGIN || "*",
    credentials: true,
  });
  
  // ...
}
```

## Использование

### Вариант 1: Cookie-based Auth (РЕКОМЕНДУЕТСЯ)

#### 1. Login с установкой cookies

```typescript
// Frontend: Login request
const response = await fetch('http://localhost:3000/api/v1/auth/login?use_cookies=true', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include', // ВАЖНО: для отправки cookies
  body: JSON.stringify({ email, password }),
});

const tokens = await response.json();
// Cookies установлены автоматически
```

#### 2. Подключение к SSE

```typescript
// Frontend: SSE connection
const eventSource = new EventSource(
  'http://localhost:3000/api/v1/job-events/stream',
  { withCredentials: true } // ВАЖНО: для отправки cookies
);

eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('SSE event:', data);
};
```

### Вариант 2: Query Parameter Auth (Fallback)

```typescript
// Frontend: SSE connection с токеном в URL
const token = localStorage.getItem('access_token');
const eventSource = new EventSource(
  `http://localhost:3000/api/v1/job-events/stream?token=${token}`
);
```

⚠️ **Внимание:** Этот метод НЕ рекомендуется для production!

## Настройка окружения

### Environment Variables

```env
# .env
CORS_ORIGIN=http://localhost:5173
NODE_ENV=production
JWT_SECRET=your-secret-key
```

### CORS Configuration

Для cookie-based auth необходимо:

- Указать конкретный origin (не `*`)
- Установить `credentials: true`

```typescript
app.enableCors({
  origin: process.env.CORS_ORIGIN || "http://localhost:5173",
  credentials: true,
});
```

## Безопасность

### Реализованные меры

1. **HttpOnly Cookies**
   - Токены недоступны JavaScript
   - Защита от XSS атак

2. **Secure Flag** (production)
   - Cookies передаются только по HTTPS
   - Автоматически включается в production

3. **SameSite: lax**
   - Защита от CSRF атак
   - Баланс между безопасностью и удобством

4. **User Filtering**
   - События фильтруются по userId
   - Пользователь получает только свои события

5. **Token Expiration**
   - Access token: 1 час
   - Refresh token: 7 дней

## Тестирование

### 1. Тест login с cookies

```bash
curl -X POST http://localhost:3000/api/v1/auth/login?use_cookies=true \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password"}' \
  -c cookies.txt -v
```

Проверьте наличие `Set-Cookie` заголовков в ответе.

### 2. Тест SSE с cookies

```bash
curl -N http://localhost:3000/api/v1/job-events/stream \
  -b cookies.txt
```

### 3. Тест SSE с query параметром

```bash
TOKEN="your-jwt-token"
curl -N "http://localhost:3000/api/v1/job-events/stream?token=$TOKEN"
```

## Миграция с query параметра на cookies

### Frontend изменения

#### Было (query параметр)

```typescript
const token = localStorage.getItem('access_token');
const eventSource = new EventSource(
  `${API_URL}/job-events/stream?token=${token}`
);
```

#### Стало (cookies)

```typescript
// 1. Login с use_cookies=true
await fetch(`${API_URL}/auth/login?use_cookies=true`, {
  method: 'POST',
  credentials: 'include',
  body: JSON.stringify({ email, password }),
});

// 2. SSE без токена в URL
const eventSource = new EventSource(
  `${API_URL}/job-events/stream`,
  { withCredentials: true }
);
```

## Troubleshooting

### Проблема: SSE не получает события

**Проверьте:**

1. Установлен ли `withCredentials: true` в EventSource
2. CORS настроен с `credentials: true`
3. Origin в CORS соответствует вашему frontend URL
4. Cookies установлены (проверьте в DevTools → Application → Cookies)

### Проблема: CORS ошибка

**Решение:**

```typescript
// Установите конкретный origin, не "*"
app.enableCors({
  origin: "http://localhost:5173", // Ваш frontend URL
  credentials: true,
});
```

### Проблема: Cookies не устанавливаются

**Проверьте:**

1. `credentials: 'include'` в fetch запросе
2. `sameSite` настройка соответствует вашему окружению
3. В development отключен ли `secure` flag

## Рекомендации для Production

1. ✅ Используйте cookie-based auth для SSE
2. ✅ Установите `NODE_ENV=production`
3. ✅ Используйте HTTPS
4. ✅ Настройте конкретный CORS origin
5. ✅ Настройте rate limiting для SSE endpoint
6. ✅ Мониторьте количество активных SSE соединений
7. ❌ НЕ используйте query параметр auth в production

## См. также

- [CHECK_NOW_INTEGRATION.md](../../web/docs/CHECK_NOW_INTEGRATION.md) - Frontend интеграция
- [API Documentation](http://localhost:3000/api/docs) - Swagger UI
- [NestJS Security](https://docs.nestjs.com/security/authentication)
