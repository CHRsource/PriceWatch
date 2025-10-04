# Быстрая настройка Mock API

## 1. Установка зависимостей

```bash
cd web
npm install -D msw uuid
npm install -D @types/uuid
```

## 2. Инициализация MSW Service Worker

```bash
npx msw init public/ --save
```

Эта команда создаст файл `public/mockServiceWorker.js`.

## 3. Интеграция в main.tsx

Отредактируйте `src/main.tsx`:

```typescript
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startMockServer } from './mocks/setup'

// Запустить моки в dev режиме
async function enableMocking() {
  if (import.meta.env.DEV) {
    await startMockServer()
    console.log('🔶 MSW Mock API запущен')
  }
}

enableMocking().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
```

## 4. Создайте .env файл

```bash
# web/.env
VITE_API_URL=/api/v1
VITE_ENABLE_MOCKS=true
```

## 5. Запуск

```bash
npm run dev
```

В консоли браузера вы увидите:

```
[MSW] Mocking enabled.
🔶 MSW Mock API запущен
```

## 6. Проверка

Откройте DevTools → Network и сделайте любой запрос к API. Вы увидите запросы перехватываются MSW.

## Альтернативный вариант: Условное включение

Если хотите включать/выключать моки через переменную окружения:

```typescript
// main.tsx
async function enableMocking() {
  if (import.meta.env.VITE_ENABLE_MOCKS === 'true') {
    const { startMockServer } = await import('./mocks/setup')
    await startMockServer()
    console.log('🔶 MSW Mock API запущен')
  }
}
```

Теперь моки включаются только если `VITE_ENABLE_MOCKS=true` в `.env`.

## Тестирование endpoints

Пример с axios:

```typescript
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

// Логин
const { data } = await api.post('/auth/login', {
  email: 'user@example.com',
  password: 'any',
})

console.log(data.access_token) // mock_token_...

// Получить watch items
const items = await api.get('/watch-items')
console.log(items.data) // { items: [...], total: 2 }
```

## Переключение на реальный API

### Вариант 1: Через .env

```bash
# .env.development (моки)
VITE_ENABLE_MOCKS=true
VITE_API_URL=/api/v1

# .env.production (реальный API)
VITE_ENABLE_MOCKS=false
VITE_API_URL=https://api.pricewatch.example.com/api/v1
```

### Вариант 2: Закомментировать вызов

```typescript
// main.tsx
// enableMocking().then(() => {  // <-- закомментировать
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
// })
```

## Использование в тестах (Vitest)

```typescript
// tests/setup.ts
import { beforeAll, afterEach, afterAll } from 'vitest'
import { setupServer } from 'msw/node'
import { handlers } from '../src/mocks/handlers'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
```

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
})
```

## Отладка

### Логировать все запросы

```typescript
// setup.ts
worker.start({
  onUnhandledRequest: 'warn',
  quiet: false, // Включить подробные логи
})
```

### Добавить задержку для симуляции сети

```typescript
// В любом handler
http.get('/api/v1/watch-items', async () => {
  await delay(1000) // 1 секунда задержки
  return HttpResponse.json({ items: [] })
})

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
```

### Симуляция ошибок

```typescript
// Временно переопределить handler
import { http, HttpResponse } from 'msw'
import { worker } from './mocks/setup'

worker.use(
  http.get('/api/v1/watch-items', () => {
    return HttpResponse.json(
      { error: { code: 'server_error', message: 'Database connection failed' } },
      { status: 500 }
    )
  })
)
```

## Готовые тестовые данные

### Пользователь

- Email: `user@example.com`
- Любой пароль (валидация отключена)

### Watch items

- 2 товара созданы по умолчанию (OZON и Wildberries)
- История цен за 30 дней автоматически сгенерирована

### Создание нового watch item

```typescript
await api.post('/watch-items', {
  url: 'https://www.ozon.ru/product/iphone-15-128gb-543210/',
  type: 'price',
  threshold: { mode: 'below', value: 79990, currency: 'RUB' },
  check_every_minutes: 180,
  cooldown_hours: 6,
  save_snapshots: true,
})
```

## Дополнительные возможности MSW

### GraphQL support

```typescript
import { graphql, HttpResponse } from 'msw'

http.query('GetUser', () => {
  return HttpResponse.json({
    data: { user: { id: '1', name: 'John' } }
  })
})
```

### Cookies

```typescript
http.get('/api/v1/me', ({ cookies }) => {
  if (!cookies.sessionId) {
    return HttpResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }
  // ...
})
```

### Request inspection

```typescript
http.post('/api/v1/watch-items', async ({ request }) => {
  const headers = request.headers
  const body = await request.json()
  console.log('Idempotency-Key:', headers.get('Idempotency-Key'))
  console.log('Body:', body)
  // ...
})
```

## Полезные ссылки

- [MSW Docs](https://mswjs.io/docs/)
- [MSW Examples](https://github.com/mswjs/examples)
- [Debugging MSW](https://mswjs.io/docs/recipes/debugging)
