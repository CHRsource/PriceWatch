# Статус Mock Service Worker (MSW)

Дата проверки: 2025-10-05

## ✅ Готовые моки

### Аутентификация (`/api/v1/auth/*`)
- ✅ `POST /auth/register` - регистрация пользователя
- ✅ `POST /auth/login` - вход в систему  
- ✅ `POST /auth/refresh` - обновление токена
- ✅ `POST /auth/logout` - выход из системы
- ✅ `POST /auth/password/reset-request` - запрос восстановления пароля
- ✅ `POST /auth/password/reset` - сброс пароля

**Тестовые данные:**
- Email: `user@example.com`
- Password: `password123`

### Watch Items (`/api/v1/watch-items/*`)
- ✅ `GET /watch-items` - список с пагинацией, фильтрацией (domain, status)
- ✅ `POST /watch-items` - создание нового наблюдения
- ✅ `GET /watch-items/:id` - получение наблюдения по ID
- ✅ `PATCH /watch-items/:id` - обновление наблюдения
- ✅ `DELETE /watch-items/:id` - удаление наблюдения
- ✅ `POST /watch-items/:id/check` - запуск ручной проверки
- ✅ `GET /watch-items/:id/history` - история цен (с агрегацией: raw, hour, day)
- ✅ `GET /watch-items/:id/snapshots` - список снимков

**Предзаполненные данные:**
- 2 тестовых товара (OZON, Wildberries)
- 30 дней истории цен с автоматической генерацией

### Notifications (`/api/v1/notifications/*`)
- ✅ `GET /notifications` - список уведомлений
- ✅ `GET /notifications/prefs` - настройки уведомлений
- ✅ `PATCH /notifications/prefs` - обновление настроек
- ✅ `POST /notifications/test` - отправка тестового уведомления
- ✅ `POST /notifications/email/verify` - верификация email
- ✅ `POST /notifications/email/confirm` - подтверждение email

### Telegram Integration (`/api/v1/integrations/telegram/*`)
- ✅ `POST /integrations/telegram/link` - получение ссылки для привязки

### Sources (`/api/v1/sources/*`)
- ✅ `GET /sources` - список поддерживаемых доменов
- ✅ `GET /sources/:domain` - информация о домене (селекторы, метрики)
- ✅ `POST /extractor/dry-run` - тестирование парсинга URL

**Поддерживаемые домены:**
- `ozon.ru` (success_ratio: 97%, avg_latency: 1500ms)
- `wildberries.ru` (success_ratio: 95%, avg_latency: 1800ms)

### User Profile (`/api/v1/me`)
- ✅ `GET /me` - получение профиля пользователя
- ✅ `PATCH /me` - обновление профиля
- ✅ `DELETE /me` - удаление аккаунта

### Health Checks
- ✅ `GET /health`
- ✅ `GET /ready`

## ⚙️ Настройка

### Файлы конфигурации
- ✅ `src/mocks/setup.ts` - инициализация MSW worker
- ✅ `src/mocks/db.ts` - in-memory база данных
- ✅ `src/mocks/handlers/` - обработчики по категориям
- ✅ `public/mockServiceWorker.js` - service worker
- ✅ `.env` - `VITE_ENABLE_MOCKS=true`

### Интеграция
- ✅ MSW интегрирован в `main.tsx`
- ✅ Запускается автоматически при `npm run dev` если `VITE_ENABLE_MOCKS=true`
- ✅ Логирует перехваченные запросы в консоль браузера

## 🔧 API клиент

- ✅ Axios client (`src/lib/api.ts`) настроен с:
  - ✅ baseURL из `.env`
  - ✅ Auto-retry на 401 с refresh token
  - ✅ Автоматическое добавление JWT в заголовки
  - ✅ Перенаправление на `/login` при истечении refresh token

## ⚠️ Требуется доработка

### Stage 1: Аутентификация
- [ ] Форма восстановления пароля (UI не реализован)
- [ ] Интеграция signup-form с MSW API

### Stage 2: Dashboard
- [ ] **Интеграция Dashboard с MSW** (сейчас использует `data.json`)
  - Добавить TanStack Query
  - Заменить статические данные на запросы к MSW
  - Добавить polling для авто-обновления
- [ ] Реализовать CreateItemDialog
- [ ] Реализовать EditItemDialog
- [ ] Реализовать ConfirmDelete dialog
- [ ] Подключить "Run check now" к MSW API
- [ ] Добавить Skeleton loaders

## 📝 Как тестировать

### 1. Запуск dev сервера
```bash
cd web
npm run dev
```

### 2. Открыть консоль браузера
В консоли должны появиться сообщения:
```
[MSW] Mocking enabled.
🔶 MSW Mock API запущен
```

### 3. Тестовые сценарии

**Аутентификация:**
1. Открыть `/login`
2. Ввести `user@example.com` / `password123`
3. Нажать "Войти"
4. Должен произойти редирект на `/dashboard`

**Dashboard:**
1. После логина откроется Dashboard
2. Видны карточки статистики (8 товаров, 7 активных, уведомления)
3. Таблица с 8 товарами
4. Пагинация работает

**Network Tab:**
- Все запросы к `/api/v1/*` помечены как перехваченные MSW
- Статус 200/201/204 в зависимости от endpoint

## 🎯 Следующие шаги

1. **Интегрировать Dashboard с MSW:**
   - Установить/настроить TanStack Query
   - Создать хуки для работы с API (`useWatchItems`, `useMutateWatchItem`)
   - Заменить `data.json` на `useQuery`

2. **Добавить CRUD диалоги:**
   - CreateItemDialog с формой
   - EditItemDialog
   - DeleteConfirmDialog

3. **Завершить Stage 1:**
   - Форма восстановления пароля
   - Интеграция SignupForm

4. **Добавить loading states:**
   - Skeleton loaders для таблицы
   - Loading спиннеры для кнопок

## 📊 Прогресс

- **Stage 0 (Setup):** ✅ 100%
- **Stage 1 (Auth):** ✅ 80%
- **Stage 2 (Dashboard):** 🔄 40%
- **Общий прогресс:** ~20%
