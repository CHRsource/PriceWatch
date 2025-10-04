# Frontend Plan — PriceWatch (React + TypeScript + shadcn/ui)

Короткий, прагматичный план фронтенда для студенческого проекта. Без овер‑инжиниринга.

---

## 1) Принципы и рамки

- **MVP-подход:** минимальный набор страниц и функций, остальное — после демо.
- **Просто и ясно:** без Redux/SSR/микрофронтов. React Query + локальный state.
- **Упрощённая навигация:** Dashboard = главная страница со всеми наблюдениями, без поиска/тегов.
- **Обновление данных:** сначала polling (`refetchInterval`), realtime — опционально.
- **UI из коробки:** shadcn/ui + Tailwind. Без кастомного дизайн‑кита.
- **Контракты:** можно подключить OpenAPI‑клиент; если нет — axios с типами.

Не‑цели: сложная i18n/аналитика/собственная чарт‑библиотека/поиск/теги/bulk-операции.

---

## 2) Технологии

- **Сборка:** Vite (React + TS)
- **UI:** Tailwind + shadcn/ui, иконки lucide-react
- **Роутер:** React Router
- **Данные:** TanStack Query + axios
- **Формы:** react-hook-form + zod
- **Таблицы:** TanStack Table
- **Графики:** Recharts (история цены)
- **Тесты:** Vitest + RTL; E2E — Playwright (1–2 смоука)
- **Моки:** MSW (по желанию)

`.env`: `VITE_API_URL`, `VITE_ENABLE_SSE=false`.

---

## 3) Структура (web/)

```
web/
  src/
    app/
      routes/
        auth/...
        dashboard/...      # Главная страница со списком всех наблюдений
        item/:id/...       # Детальная страница товара
        notifications/...
        settings/...
        sources/...
      layout.tsx
    components/
      ui/            # shadcn
      charts/        # PriceHistoryChart
      tables/        # GenericDataTable
      forms/         # WatchItemForm, NotificationPrefsForm, ProfileForm
      feedback/      # Toast, Empty, ErrorBoundary, Skeleton
      shell/         # AppShell, Sidebar, Topbar, Breadcrumbs
    features/
      auth/           # Login, Register, Forgot password
      watch-items/    # CRUD forms, Item details
      notifications/  # List, Preferences
      sources/        # List, Dry-run tester
    lib/
      api/           # openapi client ИЛИ axios-инстанс
      query/         # QueryClient
      hooks/         # useSSE (позже), useDebounce
      utils/         # формат валют, даты
      config/        # env
    styles/
    main.tsx
  index.html
  package.json
  tsconfig.json
```

---

## 4) Страницы MVP

1. **Auth** (`/auth/login`, `/auth/register`, `/auth/forgot`)
2. **Dashboard** (`/dashboard`) — список всех наблюдений пользователя (таблица), статистика (карточки), мини‑график проверок
3. **Watch Item — детальная** (`/item/:id`) — карточка настроек, график истории цены (7/30/90 дней), Snapshots, **Run check now**
4. **Notifications** (`/notifications`) — лента + Preferences + «Отправить тест»
5. **Settings** (`/settings`) — профиль, квоты, привязка Telegram, верификация email, удалить аккаунт
6. **Sources (read‑only)** (`/sources`) — поддерживаемые домены (OZON, Wildberries на старте), dry-run тестирование URL

---

## 5) Компоненты (минимум)

- shadcn: `button`, `input`, `textarea`, `select`, `checkbox`, `switch`, `card`, `dialog`, `dropdown-menu`, `form`, `toast`, `badge`, `tabs`, `table`, `pagination`, `skeleton`, `sheet`
- свои: `AppShell`, `GenericDataTable`, `PriceHistoryChart`, `WatchItemForm`, `NotificationPrefsForm`, `ConfirmDialog`, `CreateItemDialog`, `EditItemDialog`, `DryRunTester`, `UsageIndicator`, `TelegramLinkDialog`

---

## 6) Данные и сетевой слой

**Query‑ключи:** `['me']`, `['items']`, `['item', id]`, `['history', id, agg, range]`, `['snapshots', id]`, `['notifications']`, `['prefs']`, `['sources']`, `['dry-run', url]`  
**axios:** baseURL из `.env`, интерцептор 401→refresh, `Idempotency-Key` на write‑запросы, `retry: 1–2` в Query.

---

## 7) Мэппинг API → UI

- `/dashboard` ↔ `GET /watch-items`, статистика из `/me`
- `/item/:id` ↔ `GET /watch-items/{id}`, `GET /watch-items/{id}/history?agg=...`, `GET /watch-items/{id}/snapshots`, `POST /watch-items/{id}/check`
- `CRUD операции` ↔ `POST/PATCH/DELETE /watch-items/{id}`
- `/notifications` ↔ `GET /notifications`, `GET/PATCH /notifications/prefs`, `POST /notifications/test`
- `/settings` ↔ `GET/PATCH /me`, `/integrations/telegram/*`, `POST /notifications/email/verify`, `/confirm`
- `/sources` ↔ `GET /sources`, `POST /extractor/dry-run`

---

## 8) UX и безопасность (минимум)

- Токен доступа в памяти; refresh — предпочтительно httpOnly cookie (если доступно).
- Ошибки: toast + инлайн‑валидация. Skeleton на первичных загрузках.
- Тёмная тема из коробки; базовая доступность (aria, фокус‑стили).

---

## 9) Тесты (минимум)

- Юнит: `WatchItemForm`, `GenericDataTable`, `PriceHistoryChart`
- Интеграционный (MSW): создание/редактирование наблюдения
- E2E (Playwright): логин → создать наблюдение → «Проверить сейчас» → точка в истории

---

## 10) Порядок работ (3 коротких спринта)

**Спринт 0 (0.5–1 дн):** scaffold, Tailwind/shadcn, Query/axios, Layout/Router  
**Спринт 1 (~5 дн):** Auth, `/dashboard` (список + CRUD + run check), `/settings` (профиль)  
**Спринт 2 (~5 дн):** `/item/:id` (график/снимки), `/notifications` (лента+prefs), `/sources` (dry-run), Telegram интеграция

Буфер: 1–2 дня на отладку.

---

## 11) Готовность MVP — чек‑лист

- CRUD наблюдений работает, ручная проверка запускается
- История цен и график отображаются корректно
- Уведомления видны, prefs меняются
- Настройки профиля/квот доступны, Telegram привязывается
- Dry-run тестирование URL работает
- Email verification flow реализован
- CI фронта зелёный: линтеры, 10–15 тестов, сборка
