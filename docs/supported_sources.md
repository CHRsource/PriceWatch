# Поддерживаемые источники

## Текущий список (MVP)

На старте проекта PriceWatch поддерживает **только следующие магазины**:

| Магазин | Домен | Статус | Примечания |
|---------|-------|--------|------------|
| **OZON** | `ozon.ru` | ✅ Активен | Полная поддержка цены и наличия |
| **Wildberries** | `wildberries.ru` | ✅ Активен | Полная поддержка цены и наличия |

## Ограничения

- Ссылки на **любые другие домены** будут отклонены при создании наблюдения с ошибкой `400 Bad Request`
- API валидирует домен URL перед постановкой задачи на парсинг
- Dry-run тестирование (`POST /extractor/dry-run`) работает только для поддерживаемых доменов

## Техническая реализация

### Валидация на уровне API

```python
SUPPORTED_DOMAINS = ["ozon.ru", "wildberries.ru"]

def validate_url(url: str):
    domain = urlparse(url).netloc
    if domain not in SUPPORTED_DOMAINS:
        raise ValidationError(
            f"Домен {domain} не поддерживается. "
            f"Доступные домены: {', '.join(SUPPORTED_DOMAINS)}"
        )
```

### Селекторы для парсинга

Селекторы определяются автоматически через **LLM (GPT-5-mini)** и сохраняются в таблице `source_rules`:

**OZON:**

```json
{
  "domain": "ozon.ru",
  "price_selectors": ["span[data-test-id='price']", ".product-price"],
  "availability_selectors": [".availability-text"],
  "currency_hint": "₽",
  "selectors_source": "llm"
}
```

**Wildberries:**

```json
{
  "domain": "wildberries.ru",
  "price_selectors": [".price-block__final-price", "ins.price"],
  "availability_selectors": [".order__button"],
  "currency_hint": "₽",
  "selectors_source": "llm"
}
```

## Roadmap расширения

### Приоритетные кандидаты для добавления

1. **Яндекс.Маркет** (`market.yandex.ru`)
2. **DNS Shop** (`dns-shop.ru`)
3. **МВидео** (`mvideo.ru`)
4. **Eldorado** (`eldorado.ru`)
5. **Lamoda** (`lamoda.ru`)

### Критерии добавления нового магазина

- ✅ Высокий спрос от пользователей
- ✅ Стабильная структура HTML (редкие изменения)
- ✅ Отсутствие жесткой anti-bot защиты
- ✅ Публичный доступ без авторизации
- ✅ Нет официального API или API платный/ограничен

### Процесс добавления

1. Тестирование парсинга через dry-run
2. Определение селекторов через LLM
3. Добавление домена в `SUPPORTED_DOMAINS`
4. Создание записи в `source_rules`
5. Тестирование на staging
6. Мониторинг стабильности в течение недели
7. Документирование в данном файле

## Обновление документа

Последнее обновление: 2025-10-04  
Версия API: v1  
Статус: MVP
