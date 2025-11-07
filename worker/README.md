# PriceWatch Worker

Worker-сервис для обработки задач парсинга цен с интернет-магазинов (Ozon, Wildberries).
Состоит из двух компонентов:

- **Consumer** - обработчик очереди задач из Redis с persistent браузерной сессией
- **FastAPI API** - REST API для тестирования парсинга (endpoint `/dry-run`)

Использует SeleniumBase + BeautifulSoup для автоматизации браузера и парсинга страниц.

> **Требования:** Python 3.11+
>
> **Версия:** 2.0.0 (SeleniumBase, без LLM)

---

## Быстрый старт (локально)

## 1. Открыть папку worker как проект

> **Примечание:** Рекомендуется открывать папку `worker` как отдельный проект для корректной работы виртуального окружения.

## 2. Создать и активировать виртуальное окружение

Unix / macOS:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

Windows (PowerShell):

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

> **Важно:** Все дальнейшие команды выполняются при активированном виртуальном окружении.

## 3. Настроить переменные окружения

Скопируйте файл `.env.example` в `.env` и настройте параметры:

```bash
cp .env.example .env
```

Основные переменные в `.env`:

```env
# Redis URL (для локальной разработки с docker-compose.local.yml)
REDIS_URL=redis://localhost:16379

# Уровень логирования
LOG_LEVEL=INFO

# Директория профиля браузера (опционально)
# BROWSER_PROFILE_DIR=/tmp/browser_profiles/profile_1
```

## 4. Установить зависимости

```bash
python.exe -m pip install -r requirements.txt
```

## 5. Установить ChromeDriver для SeleniumBase

В активированном venv:

```bash
python -m seleniumbase install chromedriver
```

> **На Linux:** В контейнере/дистрибутиве могут потребоваться системные зависимости (wget, unzip, libnss, fonts, etc.). SeleniumBase автоматически устанавливает совместимую версию ChromeDriver.

---

## Запуск сервисов

Worker состоит из двух независимых процессов:

## Вариант 1: Redis Consumer (основной worker)

Обрабатывает очередь задач из Redis. Запускается из корня папки `worker`:

```bash
python src/consumer.py
```

При успешном запуске вы увидите:

```text
2024-11-06 14:21:00 - __main__ - INFO - ✓ Worker successfully connected to Redis at redis://localhost:16379
```

> **Требуется:** Запущенный Redis (например, через `docker-compose.local.yml` в корне проекта)

## Вариант 2: FastAPI API (тестовый endpoint)

REST API для тестирования парсинга через endpoint `/dry-run`. Запускается из корня папки `worker`:

```bash
uvicorn src.dry_run_api:app --reload --host 0.0.0.0 --port 8001
```

**Параметры:**

- `--reload` — автоматическая перезагрузка при изменениях кода
- `--host 0.0.0.0` — доступен извне (для Docker)
- `--port 8001` — порт сервера

### Тестирование API

**Swagger UI:**

```text
http://127.0.0.1:8001/docs
```

**Health check:**

```bash
curl http://127.0.0.1:8001/health
```

**Пример curl для Ozon:**

```bash
curl -sS -X POST "http://127.0.0.1:8001/dry-run" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.ozon.ru/product/..."}' | jq
```

**Пример curl для Wildberries:**

```bash
curl -sS -X POST "http://127.0.0.1:8001/dry-run" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.wildberries.ru/catalog/4846561/detail.aspx"}' | jq
```

---

## Советы по отладке и улучшению

- **Wildberries может грузиться медленно** — селекторы настроены с таймаутом 12 секунд, при необходимости можно увеличить в `wildberries_parser.py`.
- **Селекторы устарели** — обнови их в соответствующем парсере (`ozon_parser.py` или `wildberries_parser.py`). Используется fallback поиск по всей странице.
- **UC режим** — BrowserSession по умолчанию использует Undetected ChromeDriver для обхода детектирования ботов.
- **Persistent session** — одна сессия браузера используется для всех задач, что ускоряет работу. При необходимости можно вызвать `session.recreate_session()`.
- **Прокси** — для обхода блокировок добавь настройку прокси в `BrowserSession` через параметры SeleniumBase.
- **Тестирование парсеров** — используй `test_parsers.py` для ручной проверки или `/dry-run` API без очереди.

---

## Примеры полезных команд git

Создать ветку, закоммитить все изменения и запушить:

```bash
git checkout -b feature/seleniumbase-migration
git add .
git commit -m "feat(worker): migrate to SeleniumBase, remove LLM dependency"
git push -u origin feature/seleniumbase-migration
```

---

## Структура проекта

```text
worker/
├── src/
│   ├── parsers/                  # Модуль парсеров (новое)
│   │   ├── __init__.py          # Экспорты
│   │   ├── browser_session.py   # Менеджер браузерной сессии
│   │   ├── ozon_parser.py       # Парсер Ozon с селекторами
│   │   ├── wildberries_parser.py # Парсер Wildberries
│   │   └── utils.py             # Утилиты (нормализация текста, извлечение цен)
│   ├── consumer.py              # Worker для обработки очереди Redis
│   └── dry_run_api.py           # FastAPI для тестирования без очереди
├── test_parsers.py              # Скрипт для ручного тестирования
├── .env.example                 # Пример переменных окружения
├── .env                         # Локальные переменные (не в git)
├── requirements.txt             # Python зависимости (SeleniumBase)
├── Dockerfile                   # Docker образ с ChromeDriver
└── README.md                    # Документация
```

**Старые файлы** (сохранены для отката):

- `src/extractor.old/` - старый модуль с Playwright + LLM

---

## Переменные окружения

Все переменные загружаются из файла `.env` через `python-dotenv`.

| Переменная | Описание | Значение по умолчанию |
|------------|----------|----------------------|
| `REDIS_URL` | URL для подключения к Redis | `redis://redis:6379` |
| `LOG_LEVEL` | Уровень логирования (DEBUG, INFO, WARNING, ERROR) | `INFO` |
| `BROWSER_PROFILE_DIR` | Директория профиля браузера (опционально) | `/tmp/browser_profiles/profile_1` |

**Примечания:**

- Для локальной разработки с `docker-compose.local.yml` используйте `REDIS_URL=redis://localhost:16379`
- `BROWSER_PROFILE_DIR` используется для сохранения профиля браузера между запусками (cookies, localStorage и т.д.)

---

## Частые ошибки и как их чинить

- **"Worker не подключается к Redis"** — проверьте, что Redis запущен (`docker-compose.local.yml up -d redis`) и `REDIS_URL` в `.env` указан правильно
- **ChromeDriver не найден** — запустите `python -m seleniumbase install chromedriver` для установки совместимой версии
- **Браузер не запускается / падает** — проверьте системные зависимости (wget, unzip, libnss, fonts и т.п.); в Docker используйте образ с установленными зависимостями
- **Цена неверная / не найдена** — обновите селекторы в `ozon_parser.py` или `wildberries_parser.py`; проверьте логи для диагностики
- **Session becomes stale** — используйте `session.recreate_session()` для сброса браузера с чистым профилем
- **Детектирование бота** — UC режим включён по умолчанию, но при необходимости добавьте прокси или дополнительные заголовки

---

## Миграция на SeleniumBase (v2.0.0)

### Что изменилось

**Удалено:**

- ❌ Playwright для рендеринга страниц
- ❌ OpenAI LLM для определения селекторов
- ❌ Модуль `extractor/` (сохранён как `extractor.old/`)

**Добавлено:**

- ✅ SeleniumBase для автоматизации браузера
- ✅ Модуль `parsers/` с 3 компонентами (browser_session, ozon_parser, wildberries_parser)
- ✅ Persistent browser session (одна на все задачи)
- ✅ Жёстко заданные селекторы (без LLM)

### Преимущества

- 🚀 **50-70% быстрее** — persistent session вместо нового браузера на каждую задачу
- 💰 **$0 затрат** — полностью убрана зависимость от OpenAI API
- ✅ **Предсказуемость** — жёстко заданные селекторы вместо LLM
- 🛡️ **UC режим** — встроенная защита от детектирования ботов

### Откат на старую версию

Если нужно вернуться к Playwright + LLM:

```bash
rm -rf src/parsers
mv src/extractor.old src/extractor
git checkout HEAD -- requirements.txt Dockerfile .env.example src/consumer.py
```
