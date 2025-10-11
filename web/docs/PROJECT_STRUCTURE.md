# 🏗️ Структура проекта PriceWatch

## 📊 Визуальная схема

```
web/src/
│
├── 📱 app/                          # Страницы приложения
│   ├── dashboard/
│   │   └── Dashboard.tsx           # Главная страница
│   ├── forgot-password/
│   │   └── forgot-password.tsx     # Восстановление пароля
│   └── routes.ts                   # Маршруты приложения
│
├── ⚡ features/                     # Feature-based модули
│   │
│   ├── 🔐 auth/                    # Аутентификация
│   │   ├── components/
│   │   │   ├── auth-listener.tsx
│   │   │   ├── login-form.tsx
│   │   │   ├── signup-form.tsx
│   │   │   ├── forgot-password-form.tsx
│   │   │   ├── otp-form.tsx
│   │   │   ├── otp-verification-form.tsx
│   │   │   ├── reset-password-form.tsx
│   │   │   └── protected-route.tsx
│   │   ├── hooks/                  # (будущее)
│   │   └── index.ts                # Экспорты
│   │
│   ├── 👁️ watch-items/             # Наблюдения за товарами
│   │   ├── components/
│   │   │   ├── data-table/         # Табличное представление
│   │   │   │   ├── columns.tsx
│   │   │   │   ├── data-table.tsx
│   │   │   │   ├── drag-handle.tsx
│   │   │   │   ├── draggable-row.tsx
│   │   │   │   ├── table-pagination.tsx
│   │   │   │   └── table-toolbar.tsx
│   │   │   ├── cell-viewer.tsx
│   │   │   ├── watch-items-cards.tsx   # Карточное представление
│   │   │   ├── watch-items-table.tsx   # Табличное представление
│   │   │   └── index.ts
│   │   ├── hooks/                  # (будущее)
│   │   ├── types.ts                # TypeScript типы
│   │   └── index.ts                # Экспорты
│   │
│   ├── 🔔 notifications/            # (запланировано Stage 4)
│   │   └── components/
│   │
│   └── 🌐 sources/                  # (запланировано Stage 6)
│       └── components/
│
├── 🧩 components/                   # Общие компоненты
│   │
│   ├── 🎨 ui/                       # shadcn/ui базовые компоненты
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   ├── table.tsx
│   │   ├── sonner.tsx              # Toast уведомления
│   │   └── ... (25+ компонентов)
│   │
│   ├── 🏠 layout/                   # Layout компоненты
│   │   ├── app-sidebar.tsx         # Боковая панель
│   │   ├── site-header.tsx         # Хедер
│   │   ├── nav-main.tsx            # Основная навигация
│   │   ├── nav-secondary.tsx       # Вторичная навигация
│   │   ├── nav-user.tsx            # Меню пользователя
│   │   ├── nav-documents.tsx       # Навигация по документам
│   │   └── index.ts                # Экспорты
│   │
│   ├── 📊 charts/                   # Графики и визуализации
│   │   ├── chart-area-interactive.tsx
│   │   ├── chart-price-history.tsx # График истории цен
│   │   ├── mini-price-chart.tsx    # Мини-график для карточек
│   │   └── index.ts                # Экспорты
│   │
│   ├── 💬 feedback/                 # Feedback UI
│   │   ├── empty-state.tsx         # Пустое состояние
│   │   ├── error-state.tsx         # Ошибка
│   │   ├── table-skeleton.tsx      # Skeleton loader
│   │   └── index.ts                # Экспорты
│   │
│   ├── mode-toggle.tsx             # Переключатель темы
│   ├── section-cards.tsx           # Карточки секций
│   └── theme-provider.tsx          # Провайдер темы
│
├── 🔧 lib/                          # Утилиты и конфигурация
│   ├── query/
│   │   ├── client.ts               # TanStack Query клиент
│   │   ├── keys.ts                 # Query ключи
│   │   └── query-provider.tsx
│   ├── schemas/
│   │   ├── auth.ts                 # Zod схемы auth
│   │   └── watch-item.ts           # Zod схемы watch items
│   ├── api.ts                      # Axios API клиент
│   ├── config.ts                   # Конфигурация приложения
│   ├── error-handler.ts            # Обработчик ошибок + Toast helpers
│   ├── timezone.ts                 # Утилиты часовых поясов
│   └── utils.ts                    # Общие утилиты (cn, etc.)
│
├── 🌍 contexts/                     # React контексты
│   └── AuthContext.tsx             # Контекст аутентификации
│
├── 🪝 hooks/                        # Глобальные React хуки
│   └── use-mobile.ts               # Определение мобильного устройства
│
├── 🎭 mocks/                        # MSW моки для разработки
│   ├── handlers/
│   │   ├── auth.ts                 # Auth эндпоинты
│   │   ├── watch-items.ts          # Watch items эндпоинты
│   │   ├── notifications.ts        # Notifications эндпоинты
│   │   ├── sources.ts              # Sources эндпоинты
│   │   ├── user.ts                 # User эндпоинты
│   │   └── index.ts                # Агрегация
│   ├── db.ts                       # In-memory база данных
│   └── setup.ts                    # Настройка MSW
│
├── 🎨 assets/                       # Статические ресурсы
│   └── react.svg
│
├── App.tsx                         # Главный компонент
├── main.tsx                        # Entry point
├── index.css                       # Глобальные стили
└── README.md                       # 📚 Документация структуры
```

---

## 🎯 Принципы организации

### 1. **Feature-First подход**

Код организован по функциональности, а не по типу файла:

```
✅ Хорошо: features/auth/components/login-form.tsx
❌ Плохо: components/forms/auth/login-form.tsx
```

### 2. **Изоляция фич**

Каждая фича - самодостаточный модуль:

- Собственные компоненты
- Собственные хуки
- Собственные типы
- Минимум зависимостей от других фич

### 3. **Переиспользование через `components/`**

Общие компоненты, используемые в нескольких фичах, живут в `/components/`.

### 4. **Удобные экспорты**

Каждый модуль экспортирует свой API через `index.ts`:

```tsx
// Вместо:
import { LoginForm } from "@/features/auth/components/login-form"

// Используем:
import { LoginForm } from "@/features/auth"
```

---

## 📦 Зависимости между модулями

```mermaid
graph TD
    App[app/] --> Features[features/]
    App --> Components[components/]
    App --> Contexts[contexts/]
    
    Features --> Components
    Features --> Lib[lib/]
    Features --> Contexts
    Features --> Hooks[hooks/]
    
    Components --> Lib
    
    Contexts --> Lib
    
    Lib --> Mocks[mocks/]
    
    style App fill:#e3f2fd
    style Features fill:#f3e5f5
    style Components fill:#e8f5e9
    style Lib fill:#fff3e0
```

**Правила:**

- ⬇️ Зависимости идут только "вниз" по графу
- 🚫 Фичи НЕ зависят друг от друга
- ✅ Всё зависит от `lib/` (утилиты)

---

## 🚀 Преимущества структуры

### Для разработки

- 🔍 **Легко найти:** Нужен auth компонент? → `features/auth/`
- 📦 **Легко модифицировать:** Всё в одном месте
- 🗑️ **Легко удалить:** Удалил папку → удалил фичу

### Для масштабирования

- ➕ **Легко добавлять:** Новая фича = новая папка в `features/`
- 👥 **Легко разделять работу:** Каждый работает над своей фичей
- 🧪 **Легко тестировать:** Тесты рядом с кодом

### Для поддержки

- 📚 **Понятная структура:** Новичок быстро разберётся
- 🎯 **Чёткие границы:** Нет "божественных объектов"
- 🔄 **Легко рефакторить:** Изменения локализованы

---

## 📘 Где что искать?

| Что нужно | Где искать |
|-----------|------------|
| Форма логина | `features/auth/components/login-form.tsx` |
| Таблица товаров | `features/watch-items/components/data-table/` |
| Кнопка | `components/ui/button.tsx` |
| Боковая панель | `components/layout/app-sidebar.tsx` |
| График цен | `components/charts/chart-price-history.tsx` |
| API клиент | `lib/api.ts` |
| Обработчик ошибок | `lib/error-handler.ts` |
| MSW моки auth | `mocks/handlers/auth.ts` |
| Главная страница | `app/dashboard/Dashboard.tsx` |
| Роуты | `app/routes.ts` |

---

## 🔄 Статус миграции

| Stage | Фича | Статус | Расположение |
|-------|------|--------|--------------|
| 1 | Аутентификация | ✅ Завершено | `features/auth/` |
| 2 | Dashboard | 🔄 В работе | `features/watch-items/` |
| 3 | Item Details | ⏳ Запланировано | `features/watch-items/` |
| 4 | Уведомления | ⏳ Запланировано | `features/notifications/` |
| 5 | Настройки | ⏳ Запланировано | `features/settings/` |
| 6 | Источники | ⏳ Запланировано | `features/sources/` |

---

## 🎓 Для новых разработчиков

1. **Начните с `src/README.md`** - полная документация
2. **Изучите `features/auth/`** - пример готовой фичи
3. **Посмотрите `components/`** - доступные UI компоненты
4. **Читайте `lib/api.ts`** - как делать API запросы
5. **Смотрите `mocks/`** - как работают моки

**Первая задача:** Добавить новый компонент в существующую фичу.  
**Вторая задача:** Создать новую фичу с нуля.

---

**Документ обновлён:** 2025-01-11  
**Версия структуры:** 2.0 (Feature-based)
