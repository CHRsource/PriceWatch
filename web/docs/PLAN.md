# Frontend Plan — PriceWatch (React + TypeScript + shadcn/ui)

Короткий, прагматичный план фронтенда для студенческого проекта. Без овер‑инжиниринга.

**⚠️ ВАЖНО:** Разработка ведётся **только на фронтенде** с использованием **MSW (Mock Service Worker)** для имитации всех API-вызовов. Реальный бэкенд пока не готов — все эндпоинты мокаются локально.

---

## 📋 STAGE-ПЛАН РАЗРАБОТКИ

Поэтапный план с чёткими вехами, критериями готовности и зависимостями между этапами.

### Stage 0: Подготовка (Setup) — 1 день

**Цель:** Базовая инфраструктура проекта готова к разработке.

**Задачи:**

- [x] Инициализация Vite + React + TypeScript
- [x] Настройка Tailwind CSS 4.x + shadcn/ui
- [x] Установка роутера (React Router v7)
- [x] Настройка TanStack Query + axios
- [x] Базовый Layout (AppShell, Sidebar, Topbar)
- [x] Настройка `.env` (VITE_API_URL)
- [x] ESLint + Prettier конфигурация
- [x] **Mock API Setup (MSW)** — см. [MOCK_API_SETUP.md](./MOCK_API_SETUP.md)

**Критерии готовности:**

- [x] `npm run dev` запускается без ошибок
- [x] Тёмная тема работает из коробки
- [x] Роутинг переключается между страницами-заглушками
- [x] Первый API-запрос к `/health` успешен (через MSW mock)
- [x] MSW логирует перехваченные запросы в консоли

---

### Stage 1: Аутентификация — 2 дня

**Цель:** Пользователь может регистрироваться, входить и выходить из системы.

**Задачи:**

- [x] Дизайн форм Login/Register (react-hook-form + zod)
- [x] MSW моки для `/auth/*` эндпоинтов (login, register, refresh)
- [x] JWT хранение в памяти + мок refresh logic
- [x] Protected Routes (auth guard)
- [x] Дизайн Forgot Password flow (форма + подтверждение кода)
- [x] MSW моки для восстановления пароля (`/auth/forgot`, `/auth/reset`)
- [x] Toast уведомления об ошибках
- [x] Автологаут при мок-401

**Критерии готовности:**

- [x] Регистрация → мок email confirmation → login работает через MSW
- [x] Мок refresh token обновляется автоматически
- [x] При мок-истечении токена пользователь перенаправляется на /login
- [x] Форма восстановления пароля отправляет код (мок-ответ успешен)
- [x] Дизайн всех форм аутентификации готов и консистентен

---

### Stage 2: Dashboard (главная страница) — 3 дня

**Цель:** Пользователь видит список всех своих наблюдений и может управлять ими.

**Задачи:**

- [x] Дизайн Dashboard: таблица наблюдений (TanStack Table)
- [x] Колонки: URL, домен, тип, порог, статус, последняя проверка
- [x] MSW моки для `GET /watch-items` (список с пагинацией)
- [x] Дизайн CreateItemDialog + мок `POST /watch-items` (MSW мок готов)
- [x] Дизайн EditItemDialog + мок `PATCH /watch-items/{id}` (MSW мок готов)
- [x] Удаление с подтверждением + мок `DELETE /watch-items/{id}` (MSW мок готов)
- [x] Кнопка "Run check now" → мок `POST /watch-items/{id}/check` (UI + MSW мок готовы, интеграция выполнена)
- [x] Дизайн карточек статистики (всего наблюдений, активных, срабатываний)
- [ ] Пагинация + сортировка + фильтры (домен, статус)
- [x] Skeleton loaders для всех загрузок
- [x] **Интеграция Dashboard с MSW API (заменить data.json на реальные запросы)**

**Критерии готовности:**

- [x] CRUD операции работают через MSW без ошибок
- [x] Ручная проверка запускается (мок) и статус обновляется
- [ ] Таблица корректно фильтруется и сортируется
- [x] Дизайн Dashboard завершён и адаптивен

**Зависимости:** Stage 1

---

### Stage 3: Детальная страница товара — 2 дня

**Цель:** Пользователь видит полную информацию о наблюдении: график, снимки, настройки.

**Задачи:**

- [ ] Маршрут `/item/:id`
- [x] Дизайн карточки настроек (WatchItemForm)
- [x] MSW мок для `GET /watch-items/{id}`
- [x] MSW мок для `GET /watch-items/{id}/history` (с параметрами периода)
- [x] График истории цены (Recharts) с выбором периода (7/30/90 дней) - компонент готов
- [x] MSW мок для `GET /watch-items/{id}/snapshots`
- [ ] Дизайн галереи снимков HTML/PNG
- [ ] Кнопка скачивания снимка (мок подписанной ссылки)
- [ ] Breadcrumbs навигация
- [x] Кнопка "Run check now" + индикатор выполнения (мок)

**Критерии готовности:**

- [ ] График отображает мок-историю за выбранный период
- [ ] Мок-снимки загружаются и открываются в новом окне
- [ ] Изменения настроек сохраняются корректно (мок `PATCH`)
- [ ] Дизайн детальной страницы завершён

**Зависимости:** Stage 2

---

### Stage 4: Уведомления — 2 дня

**Цель:** Пользователь управляет настройками уведомлений и видит их историю.

**Задачи:**

- [x] Дизайн страницы `/notifications`
- [x] MSW мок для `GET /notifications`
- [ ] Дизайн ленты уведомлений (таблица: дата, товар, канал, статус)
- [ ] Дизайн формы Preferences (NotificationPrefsForm)
  - Каналы (email/telegram), тихие часы, анти-дребезг
- [x] MSW мок для `GET/PATCH /notifications/prefs`
- [x] Кнопка "Send test notification" + мок `POST /notifications/test`
- [x] Дизайн Email verification flow (мок)
- [x] Дизайн Telegram link dialog (мок) - MSW мок готов

**Критерии готовности:**

- [ ] Мок-история уведомлений загружается и фильтруется
- [ ] Изменение настроек сохраняется (мок)
- [ ] Тестовое уведомление показывает мок-успех
- [ ] Дизайн страницы уведомлений завершён

**Зависимости:** Stage 2

---

### Stage 5: Настройки профиля — 1 день

**Цель:** Пользователь может редактировать профиль, видеть квоты, управлять интеграциями.

**Задачи:**

- [ ] Дизайн страницы `/settings`
- [x] MSW мок для `GET/PATCH /me`
- [ ] Дизайн формы профиля (ProfileForm): timezone, name
- [ ] Дизайн карточки квот (Usage Indicator) с мок-данными
- [x] Дизайн Telegram интеграции (link/unlink) + MSW моки
- [x] Email verification status (мок)
- [x] Кнопка "Delete account" с двойным подтверждением + мок `DELETE`

**Критерии готовности:**

- [ ] Профиль обновляется корректно (мок)
- [ ] Квоты отображают мок-использование
- [ ] Telegram мок-привязка работает
- [ ] Дизайн Settings завершён

**Зависимости:** Stage 4

---

### Stage 6: Источники и Dry-run — 1 день

**Цель:** Пользователь видит поддерживаемые магазины и может протестировать URL.

**Задачи:**

- [ ] Дизайн страницы `/sources`
- [x] MSW мок для `GET /sources`
- [ ] Дизайн таблицы доменов (ozon.ru, wildberries.ru)
- [ ] Карточки с мок-метриками (success ratio, latency, status)
- [ ] Дизайн Dry-run тестера (DryRunTester)
  - Форма ввода URL
  - [x] MSW мок для `POST /extractor/dry-run`
  - Отображение мок-результата парсинга (цена, наличие, селекторы)

**Критерии готовности:**

- [ ] Список источников загружается из MSW
- [ ] Dry-run возвращает мок-данные для поддерживаемых доменов
- [ ] Ошибки валидации URL обрабатываются корректно
- [ ] Дизайн Sources завершён

**Зависимости:** Stage 2

---

### Stage 7: Полировка UX/UI — 1 день

**Цель:** Приложение выглядит завершённым и удобным.

**Задачи:**

- [ ] Единый стиль для всех форм (консистентный дизайн)
- [ ] Анимации переходов (fade-in, slide)
- [ ] Empty states (нет данных) — дизайн и иллюстрации
- [ ] Error boundaries
- [ ] Loading states везде (скелетоны, спиннеры)
- [ ] Мобильная адаптация (responsive дизайн)
- [ ] Доступность (aria-labels, focus states)
- [ ] Финальная UI-полировка: отступы, цвета, типографика

**Критерии готовности:**

- [ ] Все страницы выглядят консистентно
- [ ] Анимации плавные, не раздражают
- [ ] Приложение работает на экранах 320px+
- [ ] Lighthouse accessibility > 90

**Зависимости:** Stage 6

---

### Stage 8: Тестирование — 2 дня

**Цель:** Критичные пути покрыты тестами, CI проходит зелёным.

**Задачи:**

- [ ] Vitest + RTL setup
- [ ] Юнит-тесты форм (WatchItemForm, NotificationPrefsForm)
- [ ] Юнит-тесты компонентов (GenericDataTable, PriceHistoryChart)
- [ ] Расширение MSW моков для всех edge cases
- [ ] Playwright E2E (1-2 smoke-теста с MSW)
  - Login (мок) → Create watch item (мок) → Run check (мок) → Verify history point (мок)
- [ ] CI pipeline (lint + test + build)

**Критерии готовности:**

- [ ] 10-15 тестов проходят локально с MSW
- [ ] CI проходит без ошибок
- [ ] E2E smoke-тест с моками завершается успешно

**Зависимости:** Stage 7

---

### Stage 9: Деплой и документация — 1 день

**Цель:** Приложение развёрнуто и задокументировано.

**Задачи:**

- [ ] Docker образ для фронтенда (работает с MSW)
- [ ] Nginx конфигурация (SPA routing)
- [ ] `.env` для demo окружения (без реального API)
- [ ] Документация: README, архитектура, описание моков
- [ ] Демо-видео или скриншоты UI
- [ ] Подготовка дизайн-макетов для презентации

**Критерии готовности:**

- [ ] `docker compose up` поднимает фронт с MSW
- [ ] Приложение доступно по URL и работает с моками
- [ ] README содержит инструкции по запуску и описание мок-данных

**Зависимости:** Stage 8

---

## Итоговая временная оценка

| Stage     | Название           | Длительность | Статус               |
| --------- | ------------------ | ------------ | -------------------- |
| 0         | Setup              | 1 день       | ✅ Done (100%)       |
| 1         | Аутентификация     | 2 дня        | ✅ Done (100%)       |
| 2         | Dashboard          | 3 дня        | 🔄 In Progress (85%) |
| 3         | Детальная страница | 2 дня        | ⏳ Pending           |
| 4         | Уведомления        | 2 дня        | ⏳ Pending           |
| 5         | Настройки          | 1 день       | ⏳ Pending           |
| 6         | Источники          | 1 день       | ⏳ Pending           |
| 7         | Полировка          | 1 день       | ⏳ Pending           |
| 8         | Тестирование       | 2 дня        | ⏳ Pending           |
| 9         | Деплой             | 1 день       | ⏳ Pending           |
| **Итого** |                    | **16 дней**  | **~45% готовности**  |

---

## Граф зависимостей

```mermaid
graph TD
    S0[Stage 0: Setup]
    S1[Stage 1: Auth]
    S2[Stage 2: Dashboard]
    S3[Stage 3: Item Details]
    S4[Stage 4: Notifications]
    S5[Stage 5: Settings]
    S6[Stage 6: Sources]
    S7[Stage 7: Polish]
    S8[Stage 8: Testing]
    S9[Stage 9: Deploy]

    S0 --> S1
    S1 --> S2
    S2 --> S3
    S2 --> S4
    S2 --> S6
    S4 --> S5
    S6 --> S7
    S5 --> S7
    S3 --> S7
    S7 --> S8
    S8 --> S9
```

---

## 1) Принципы и рамки

- **MVP-подход:** минимальный набор страниц и функций, остальное — после демо.
- **Просто и ясно:** без Redux/SSR/микрофронтов. React Query + локальный state.
- **Упрощённая навигация:** Dashboard = главная страница со всеми наблюдениями, без поиска/тегов.
- **Обновление данных:** polling (`refetchInterval`) работает с MSW моками.
- **UI из коробки:** shadcn/ui + Tailwind. Без кастомного дизайн‑кита.
- **Моки вместо API:** все эндпоинты мокаются через MSW — реальный бэкенд не требуется.
- **Фокус на дизайн:** приоритет на UI/UX, готовые макеты для всех страниц.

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
- **Моки:** MSW (обязательно — все API эндпоинты)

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
**axios:** baseURL из `.env` (не используется, все запросы перехватывает MSW), интерцептор мок-401→refresh, `retry: 1–2` в Query.  
**MSW:** все эндпоинты мокаются в `src/mocks/handlers/`.

---

## 7) Мэппинг API → UI

- `/dashboard` ↔ MSW: `GET /watch-items`, статистика из `GET /me`
- `/item/:id` ↔ MSW: `GET /watch-items/{id}`, `GET /watch-items/{id}/history?agg=...`, `GET /watch-items/{id}/snapshots`, `POST /watch-items/{id}/check`
- `CRUD операции` ↔ MSW: `POST/PATCH/DELETE /watch-items/{id}`
- `/notifications` ↔ MSW: `GET /notifications`, `GET/PATCH /notifications/prefs`, `POST /notifications/test`
- `/settings` ↔ MSW: `GET/PATCH /me`, `/integrations/telegram/*`, `POST /notifications/email/verify`, `/confirm`
- `/sources` ↔ MSW: `GET /sources`, `POST /extractor/dry-run`

---

## 8) UX и безопасность (минимум)

- Токен доступа в памяти; мок refresh logic (MSW возвращает новый токен).
- Ошибки: toast + инлайн‑валидация. Skeleton на всех загрузках.
- Тёмная тема из коробки; базовая доступность (aria, фокус‑стили).
- Все критичные пути работают через MSW без реального бэкенда.

---

## 9) Тесты (минимум)

- Юнит: `WatchItemForm`, `GenericDataTable`, `PriceHistoryChart`
- Интеграционный (MSW): создание/редактирование наблюдения с моками
- E2E (Playwright + MSW): логин → создать наблюдение → «Проверить сейчас» → точка в истории (всё через моки)

---

## 10) Порядок работ (3 коротких спринта)

**Спринт 0 (0.5–1 дн):** scaffold, Tailwind/shadcn, Query/axios, Layout/Router, MSW setup  
**Спринт 1 (~5 дн):** Auth (дизайн + MSW моки), `/dashboard` (дизайн + список + CRUD + run check через MSW), `/settings` (дизайн + профиль)  
**Спринт 2 (~5 дн):** `/item/:id` (дизайн + график/снимки через MSW), `/notifications` (дизайн + лента+prefs через MSW), `/sources` (дизайн + dry-run через MSW), Telegram интеграция (мок)

Буфер: 1–2 дня на отладку.

---

## 11) Готовность MVP — чек‑лист

- CRUD наблюдений работает через MSW, ручная проверка запускается (мок)
- История цен и график отображаются корректно с мок-данными
- Уведомления видны, prefs меняются (через MSW)
- Настройки профиля/квот доступны, Telegram мок-привязка работает
- Dry-run тестирование URL работает (MSW моки)
- Email verification flow реализован (мок)
- Дизайн всех страниц завершён и консистентен
- CI фронта зелёный: линтеры, 10–15 тестов с MSW, сборка
