# PriceWatch Worker

Worker-сервис для обработки задач парсинга цен с интернет-магазинов (Ozon, Wildberries).
Состоит из двух компонентов:

- **Consumer** - обработчик очереди задач из Redis
- **FastAPI API** - REST API для тестирования парсинга (endpoint `/dry-run`)

Использует Playwright + BeautifulSoup для рендеринга и парсинга страниц.

> **Требования:** Python 3.9+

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

# OpenAI API ключ (опционально, для LLM определения селекторов)
OPENAI_API_KEY=your-openai-api-key
```

## 4. Установить зависимости

```bash
pip install -r requirements.txt
```

## 5. Установить браузеры для Playwright

В активированном venv:

```bash
python -m playwright install chromium
# или, если доступна команда playwright:
# playwright install chromium
```

> **На Linux:** В контейнере/дистрибутиве может потребоваться установить системные зависимости (libnss, fonts, etc.). Если Playwright падает — смотрите ошибки и установите недостающие пакеты.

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
uvicorn src.extractor.app:app --reload --host 0.0.0.0 --port 8000
```

**Параметры:**

- `--reload` — автоматическая перезагрузка при изменениях кода
- `--host 0.0.0.0` — доступен извне (для Docker)
- `--port 8000` — порт сервера

### Тестирование API

**Swagger UI:**

```text
http://127.0.0.1:8000/docs
```

**Пример curl для Ozon:**

```bash
curl -sS -X POST "http://127.0.0.1:8000/dry-run" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.ozon.ru/product/...", "save_snapshot": false}' | jq
```

**Пример curl для Wildberries:**

```bash
curl -sS -X POST "http://127.0.0.1:8000/dry-run" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.wildberries.ru/catalog/4846561/detail.aspx", "save_snapshot": false}' | jq
```

---

## Советы по отладке и улучшению

- **Wildberries может грузиться медленно** — увеличь таймауты в `render_page` (параметр `timeout`) и жди селектор `h3.color_danger`.
- Если часто получать неверную цену — используй приоритетные site-пассылы (в нашем коде для Ozon и WB уже есть жёсткие селекторы).
- Для стабильности на удалённом сервере используй headless + пользовательский `user_agent` и `context.add_init_script` (уже есть в коде).
- При частых запросах/блокировках — разверни в облаке с ротацией IP либо добавь прокси.
- ЛЛМ (OpenAI) — только для генерации селекторов; можно отключать (fallback селекторы уже предусмотрены).

---

## Примеры полезных команд git

Создать ветку, закоммитить все изменения и запушить:

```bash
git checkout -b feature/api-worker-extractor
git add .
git commit -m "feat(extractor): add LLM fallback + site-specific selectors for Ozon & WB (WB slow, needs optimization)"
git push -u origin feature/api-worker-extractor
```

---

## Структура проекта

```text
worker/
├── src/
│   ├── extractor/           # FastAPI приложение для тестирования
│   │   ├── app.py          # REST API endpoint /dry-run
│   │   ├── parser.py       # Playwright + BeautifulSoup парсер
│   │   ├── llm_client.py   # OpenAI клиент для определения селекторов
│   │   └── schemas.py      # Pydantic схемы
│   └── consumer.py         # Worker для обработки очереди Redis
├── .env.example            # Пример переменных окружения
├── .env                    # Локальные переменные (не в git)
├── requirements.txt        # Python зависимости
└── README.md              # Документация
```

---

## Переменные окружения

Все переменные загружаются из файла `.env` через `python-dotenv`.

| Переменная | Описание | Значение по умолчанию |
|------------|----------|----------------------|
| `REDIS_URL` | URL для подключения к Redis | `redis://redis:6379` |
| `LOG_LEVEL` | Уровень логирования (DEBUG, INFO, WARNING, ERROR) | `INFO` |
| `OPENAI_API_KEY` | API ключ для OpenAI (опционально) | - |

**Примечания:**

- Для локальной разработки с `docker-compose.local.yml` используйте `REDIS_URL=redis://localhost:16379`
- `OPENAI_API_KEY` используется только для LLM определения селекторов. Если не указан, используются встроенные селекторы для Ozon и Wildberries

---

## Частые ошибки и как их чинить

- **"Worker не подключается к Redis"** — проверьте, что Redis запущен (`docker-compose.local.yml up -d redis`) и `REDIS_URL` в `.env` указан правильно
- **Playwright не запускается / падает** — проверьте системные зависимости (glibc, libs, fontconfig и т.п.); в контейнере используйте официальные образы с браузер-зависимостями
- **Цена неверная / много значений** — проверьте `extract_by_selector` и приоритизацию селекторов; для Wildberries используйте `h3[class*='color_danger']` и применяйте `extract_first_price`
- **LLM возвращает некорректный JSON** — код содержит fallback селекторы для Ozon/WB; можно оставить `OPENAI_API_KEY` пустым
