# PriceWatch Worker

Фоновый сервис для парсинга цен и наличия товаров с использованием Playwright и LLM.

## 🚀 Быстрый старт

### Предварительные требования

- Python >= 3.11
- pip или poetry

### Установка

1. Установите зависимости:

```bash
pip install -r requirements.txt
```

2. Установите браузеры Playwright:

```bash
python -m playwright install --with-deps
```

3. Настройте переменные окружения:

```bash
# Создайте .env файл с необходимыми параметрами
# Например, API ключи для LLM
```

4. Запустите сервис:

```bash
uvicorn src.extractor.app:app --host 0.0.0.0 --port 9000
```

Сервис будет доступен по адресу: `http://localhost:9000`

## 🏗️ Архитектура

```
src/
└── extractor/           # Модуль извлечения данных
    ├── __init__.py
    ├── app.py           # FastAPI приложение
    ├── parser.py        # Парсинг с Playwright
    ├── llm_client.py    # Интеграция с LLM
    └── schemas.py       # Pydantic модели
```

## 🛠️ Основные компоненты

### Parser (parser.py)

Отвечает за извлечение данных со страниц товаров:

- `render_page()` - рендеринг страницы через Playwright
- `extract_by_selector()` - извлечение данных по CSS селекторам
- `extract_first_price()` - парсинг цены из текста
- Специальные обработчики для OZON и Wildberries

### LLM Client (llm_client.py)

Использует LLM для автоматического определения селекторов:

- `ask_llm_for_selectors()` - получение селекторов для новых сайтов
- Поддержка различных LLM провайдеров (OpenAI, и др.)

### API (app.py)

FastAPI эндпоинты для тестирования парсинга:

- `POST /dry-run` - тестовый запуск парсинга для URL

## 📋 Команды разработки

```bash
# Форматирование кода
make format              # Black + isort

# Проверка стиля
make lint                # Flake8

# Запуск сервиса
uvicorn src.extractor.app:app --reload --port 9000

# Установка dev зависимостей
pip install -r requirements-dev.txt
```

## 🔧 Поддерживаемые магазины

### ✅ Реализовано

- **OZON** - полная поддержка парсинга цен и наличия
- **Wildberries** - полная поддержка парсинга цен и наличия

### 🚧 Планируется

- Обход защиты от ботов (Cloudflare, reCAPTCHA)
- Кэширование результатов в Redis

## 🧪 Тестирование

### Dry-run тестирование

Используйте эндпоинт `/dry-run` для тестирования парсинга:

```bash
curl -X POST http://localhost:9000/dry-run \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://www.ozon.ru/product/...",
    "headless": true
  }'
```

Ответ:

```json
{
  "url": "https://www.ozon.ru/product/...",
  "price": 1299.99,
  "currency": "RUB",
  "available": true,
  "title": "Название товара",
  "html_snippet": "...",
  "screenshot_path": null
}
```

## 🐳 Docker

### Сборка образа

```bash
docker build -t pricewatch-worker .
```

### Запуск контейнера

```bash
docker run -p 9000:9000 pricewatch-worker
```

## 📦 Зависимости

### Основные

- **FastAPI** - веб-фреймворк для API
- **Playwright** - автоматизация браузера для парсинга
- **BeautifulSoup4** - парсинг HTML
- **OpenAI** - интеграция с LLM для определения селекторов
- **Pydantic** - валидация данных

### Разработка

- **black** - форматирование кода
- **isort** - сортировка импортов
- **flake8** - линтинг

## 🔐 Безопасность

- Используйте headless режим браузера в продакшене
- Храните API ключи LLM в переменных окружения
- Настройте rate limiting для предотвращения блокировок
- Используйте прокси при необходимости

## 📝 Добавление нового магазина

1. Изучите структуру страницы товара
2. Определите CSS селекторы для цены, наличия, названия
3. Добавьте обработчик в `parser.py`:

```python
def extract_by_selector(html: str, selector: str = None, site: Optional[str] = None):
    if site == "новый_магазин":
        # Специальная логика для нового магазина
        pass
```

4. Протестируйте через `/dry-run`
5. Обновите документацию в `docs/supported_sources.md`

## 🤝 Участие в разработке

### Правила работы

1. ✅ Следуйте PEP 8 стилю кода
2. ✅ Используйте `make format` перед коммитом
3. ✅ Проверяйте код через `make lint`
4. ✅ Тестируйте изменения через `/dry-run`
5. ✅ Документируйте новые функции
6. ✅ Обновляйте `docs/supported_sources.md` при добавлении магазинов

### Git workflow

```bash
# Создайте ветку для задачи
git checkout -b feature/название-задачи

# Делайте коммиты
git add .
git commit -m "feat(parser): добавлен парсер для нового магазина"

# Запушьте ветку
git push -u origin feature/название-задачи

# Создайте Merge Request
```

## 📚 Документация

- **Поддерживаемые магазины**: `/docs/supported_sources.md`
- **Архитектура**: `/docs/architecture.md`
- **API спецификация**: `/docs/api.md`

## 👥 Команда

PriceWatch Team
