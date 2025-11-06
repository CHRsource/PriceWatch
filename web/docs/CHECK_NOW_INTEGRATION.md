# Интеграция функции "Проверить сейчас"

## 🔔 Важно: SSE по умолчанию отключен

Server-Sent Events (SSE) для real-time обновлений **отключены по умолчанию** и требуют дополнительной настройки бэкенда.

Приложение полностью функционально без SSE - обновления происходят через обычный polling React Query при:

- Нажатии кнопки "Проверить сейчас"
- Периодическом автоматическом обновлении кэша

**Для включения SSE:**

1. Настроить бэкенд на чтение JWT токена из query параметра `token`
2. Установить `VITE_ENABLE_SSE=true` в `.env`
3. См. раздел "Настройка SSE" ниже

## ✅ Выполненные изменения

### 1. Обновление схемы статусов

**Файл:** `web/src/lib/schemas/watch-item.ts`

Добавлены новые статусы для отслеживания процесса проверки:

- `pending` - задача создана и ожидает выполнения
- `running` - задача в процессе выполнения

```typescript
status: z.enum(["active", "paused", "pending", "running"])
```

### 2. Обновление типов API

**Файл:** `web/src/lib/api.ts`

Обновлен интерфейс `UpdateWatchItemPayload` для поддержки новых статусов:

```typescript
export interface UpdateWatchItemPayload {
  // ...
  status?: "active" | "paused" | "pending" | "running"
}
```

### 3. Визуальные индикаторы в компонентах

#### WatchItemsCards (`web/src/features/watch-items/components/watch-items-cards.tsx`)

**Изменения:**

- Добавлен импорт `IconLoader2` для анимированного спиннера
- Добавлен бейдж со статусом загрузки рядом с названием товара
- Кнопка "Проверить сейчас" отключается во время выполнения проверки
- Иконка кнопки меняется на спиннер во время загрузки

**Пример:**

```tsx
{(item.status === "pending" || item.status === "running") && (
  <Badge variant="outline" className="bg-blue-500/10 text-blue-500">
    <IconLoader2 className="size-3 animate-spin" />
    {item.status === "pending" ? "Ожидание..." : "Выполняется..."}
  </Badge>
)}
```

#### WatchItemsTable (`web/src/features/watch-items/components/watch-items-table.tsx`)

**Изменения:**

- Добавлен импорт `IconLoader2`
- Обновлена колонка "Статус" для отображения `pending` и `running`
- Пункт меню "Проверить сейчас" отключается во время проверки
- Иконка меняется на спиннер

**Логика отображения статуса:**

```tsx
if (status === "pending" || status === "running") {
  return (
    <Badge variant="outline" className="text-blue-500">
      <IconLoader2 className="size-3.5 animate-spin" />
      {status === "pending" ? "Ожидание..." : "Выполняется..."}
    </Badge>
  )
}
```

### 4. SSE для real-time обновлений

#### Новый хук: `useJobEvents`

**Файл:** `web/src/features/watch-items/hooks/use-job-events.ts`

Хук для подключения к Server-Sent Events (SSE) для получения обновлений в реальном времени.

**Особенности:**

- Автоматически подключается к endpoint `/job-events/stream`
- Слушает события типов: `job:status`, `watchItem:update`, `priceHistory:new`
- Автоматически обновляет кэш React Query при получении событий
- Переподключается при потере связи
- Поддерживает фильтрацию по конкретному `watchItemId`

**Использование:**

```tsx
// Подключение ко всем событиям
useJobEvents()

// Подключение к событиям конкретного товара
useJobEvents(watchItemId)
```

**⚠️ Важное замечание о безопасности:**

EventSource API не поддерживает кастомные HTTP заголовки. В текущей реализации токен передается через query параметр:

```typescript
const urlWithAuth = `${url}${watchItemId ? "&" : "?"}token=${token}`
```

**Для production рекомендуется:**

- Использовать cookie-based authentication для SSE
- Настроить прокси-сервер для добавления заголовков
- Или перейти на WebSocket для двунаправленной связи

#### Интеграция в компоненты

**Dashboard** (`web/src/app/dashboard/Dashboard.tsx`):

```tsx
import { useJobEvents } from "@/features/watch-items"

export default function Dashboard() {
  // ...
  useJobEvents() // Подключаемся к SSE
  // ...
}
```

**PriceHistory** (`web/src/app/price-history/PriceHistory.tsx`):

```tsx
import { useJobEvents } from "@/features/watch-items"

export default function PriceHistory() {
  // ...
  useJobEvents() // Подключаемся к SSE
  // ...
}
```

## 🎯 Функциональность

### Пользовательский опыт

1. **Запуск проверки:**
   - Пользователь нажимает кнопку "Проверить сейчас"
   - Кнопка отключается и показывает спиннер
   - Рядом с товаром появляется бейдж "Ожидание..."

2. **Выполнение проверки:**
   - Статус меняется на "Выполняется..." через SSE
   - Все индикаторы обновляются автоматически
   - Кнопка остается отключенной

3. **Завершение проверки:**
   - Статус возвращается к "Активно"
   - Обновляются данные о цене и наличии
   - Кнопка становится активной снова

### Типы событий SSE

#### job:status

```json
{
  "type": "job:status",
  "jobId": "job_123",
  "watchItemId": "uuid",
  "status": "running" | "done" | "failed",
  "result": {
    "price": "1234 ₽",
    "in_stock": true,
    "duration_ms": 3500,
    "parsed_at": "2025-01-06T14:00:00Z"
  }
}
```

#### watchItem:update

```json
{
  "type": "watchItem:update",
  "watchItemId": "uuid",
  "status": "active" | "paused" | "pending" | "running"
}
```

#### priceHistory:new

```json
{
  "type": "priceHistory:new",
  "watchItemId": "uuid",
  "price": 1234.00,
  "inStock": true,
  "checkedAt": "2025-01-06T14:00:00Z"
}
```

## 🔧 Настройка бэкенда

Для работы SSE необходимо убедиться, что бэкенд настроен правильно:

### CORS для SSE

Добавьте в `.env`:

```env
FRONTEND_URL=http://localhost:5173
```

Убедитесь, что CORS настроен для поддержки SSE:

```typescript
app.enableCors({
  origin: process.env.FRONTEND_URL,
  credentials: true,
  exposedHeaders: ['Content-Type', 'Cache-Control'],
});
```

### Endpoint SSE

Backend endpoint: `GET /job-events/stream`

Query параметры:

- `watchItemId` (опционально) - фильтрация событий по товару
- `token` (требуется) - JWT токен для аутентификации

### Настройка бэкенда для SSE с JWT в query параметре

**ВАЖНО:** По умолчанию бэкенд NestJS проверяет JWT токен только в заголовке `Authorization`. Для работы SSE необходимо добавить поддержку токена из query параметра.

**Вариант 1: Обновить JWT Guard (рекомендуется для SSE endpoint)**

Создайте специальный guard для SSE в `api/src/modules/job/guards/sse-auth.guard.ts`:

```typescript
import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class SseAuthGuard extends AuthGuard('jwt') {
  getRequest(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    
    // Проверяем токен в query параметре для SSE
    if (request.query?.token) {
      request.headers.authorization = `Bearer ${request.query.token}`;
    }
    
    return request;
  }
}
```

Используйте его в контроллере:

```typescript
@Get('stream')
@UseGuards(SseAuthGuard)
stream(@Query('watchItemId') watchItemId?: string) {
  // ...
}
```

**Вариант 2: Cookie-based authentication (более безопасно)**

Настройте cookie-based JWT auth и используйте httpOnly cookies для SSE.

## 📝 Известные ограничения

1. **Безопасность токена в SSE:**
   - Токен передается через URL query параметр
   - Не рекомендуется для production без дополнительной защиты

2. **Переподключение:**
   - EventSource автоматически переподключается при обрыве
   - Может потребоваться дополнительная логика для обработки длительных отключений

3. **Поддержка браузеров:**
   - EventSource поддерживается всеми современными браузерами
   - Не работает в IE (но это OK для современных проектов)

## 🚀 Следующие шаги

1. **Безопасность SSE:**
   - Реализовать cookie-based auth для SSE
   - Или настроить прокси для добавления заголовков
   - Рассмотреть переход на WebSocket

2. **Улучшения UX:**
   - Добавить toast уведомления о завершении проверки
   - Показывать прогресс проверки
   - Добавить звуковые уведомления (опционально)

3. **Оптимизация:**
   - Кэширование SSE соединений
   - Переиспользование одного соединения для всех компонентов
   - Graceful degradation при отсутствии SSE

4. **Тестирование:**
   - Unit тесты для хука useJobEvents
   - E2E тесты для flow проверки товара
   - Тесты на обработку ошибок SSE
