# Dashboard PriceWatch

Dashboard адаптирован для системы отслеживания цен товаров из интернет-магазинов (OZON, Wildberries).

## Структура

### Компоненты

1. **SectionCards** (`/components/section-cards.tsx`)
   - Отображает статистику: всего наблюдений, активные проверки, уведомления, средняя экономия
   - Динамически рассчитывает показатели на основе данных

2. **WatchItemsTable** (`/components/watch-items-table.tsx`)
   - Таблица со списком отслеживаемых товаров
   - Колонки: товар, цена, наличие, условие, статус, последняя проверка, уведомления
   - Действия: проверить сейчас, приостановить/возобновить, редактировать, удалить

3. **ChartPriceHistory** (`/components/chart-price-history.tsx`)
   - График истории цен для детальной страницы товара
   - Показывает динамику изменения цены за 7/30/90 дней
   - Будет использован на странице `/item/:id`

### Данные

**data.json** - Mock данные с 8 товарами:

- Apple MacBook Pro 14" M3 Pro (ozon.ru)
- iPhone 15 Pro 256GB (wildberries.ru)
- Sony PlayStation 5 (ozon.ru)
- Samsung Galaxy Watch 6 (wildberries.ru)
- Apple AirPods Pro 2 (ozon.ru)
- Dyson V15 Detect (wildberries.ru)
- Logitech MX Master 3S (ozon.ru)
- LG OLED C3 55" (wildberries.ru)

Каждый товар содержит:

```typescript
{
  id: string                 // UUID
  url: string                // URL товара
  domain: string             // ozon.ru | wildberries.ru
  productName: string        // Название товара
  currentPrice: number       // Текущая цена
  previousPrice: number      // Предыдущая цена
  currency: string           // RUB
  inStock: boolean           // Наличие
  thresholdMode: string      // below | change_pct | in_stock
  thresholdValue?: number    // Порог для режима "below"
  thresholdPercent?: number  // Порог для режима "change_pct"
  status: string             // active | paused
  checkIntervalMin: number   // Интервал проверки в минутах
  lastCheckedAt: string      // ISO дата последней проверки
  createdAt: string          // ISO дата создания
  notificationCount: number  // Количество отправленных уведомлений
}
```

## Схемы

**watch-item.ts** (`/lib/schemas/watch-item.ts`)

- Zod схема для валидации данных товаров
- Используется в компонентах для type safety

## Особенности

- **Статистика в реальном времени**: карточки динамически пересчитывают показатели на основе данных
- **Компактная таблица**: все ключевые данные о товарах на одном экране
- **Цветовая индикация**: зеленый для снижения цен, красный для повышения
- **Badges для доменов**: синий для OZON, фиолетовый для Wildberries
- **Меню действий**: быстрый доступ к операциям для каждого товара
- **Адаптивный дизайн**: работает на всех устройствах

## Соответствие проекту

Dashboard полностью соответствует документации PriceWatch:

- ✅ Поддержка OZON и Wildberries (из architecture.md)
- ✅ Три режима отслеживания: below, change_pct, in_stock (из data_model.md)
- ✅ История цен с графиком (из mvp_scope.md)
- ✅ Статус active/paused для наблюдений (из data_model.md)
- ✅ Отображение уведомлений (из PLAN.md)

## Будущие улучшения

Согласно PLAN.md, можно добавить:

- [ ] Интеграция с MSW для mock API
- [ ] Фильтрация по домену и статусу
- [ ] Пагинация с настройкой количества строк
- [ ] Сортировка по колонкам
- [ ] Детальная страница товара (`/item/:id`)
- [ ] Создание нового наблюдения через диалог
- [ ] Редактирование настроек наблюдения
