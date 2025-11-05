# PriceWatch Extractor

Лёгкий FastAPI-сервис для "dry-run" извлечения цены/наличия с карточек товаров на Ozon и Wildberries.
Использует Playwright + BeautifulSoup для рендеринга и парсинга.

> Требования: Python 3.9+ (в проекте использовалась 3.9).

---

# Быстрый старт (локально)

## 1. Открыть папку worker как проект

P.S. иначе была ошибка с тем, что среда разработки не видит venv, если открыть именно PriceWatch

## 2. Создать и активировать виртуальное окружение (в терминале из worker)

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

!!! Все дальнейшие команды, например установка зависимостей, выполняется при активированном venv

## 3. requirements.txt (пример)

Просмотри файл `requirements.txt`.

Установить зависимости (также из worker):

```bash
pip install -r requirements.txt
```

## 4. Установить браузеры для Playwright

В активированном venv:

```bash
python -m playwright install chromium
# или, если у тебя доступна команда playwright:
# playwright install chromium
```

> На Linux в контейнере/дистрибутиве может потребоваться установить системные зависимости (libnss, fonts, etc.). Если Playwright падает — смотри ошибки и установи недостающие пакеты.


## 5. Как запускать приложение (dev)

Если твои файлы лежат в `src/extractor/app.py`, запусти из корня репозитория (worker) так:

```bash
# из корня:
cd src
uvicorn extractor.app:app --reload --host 0.0.0.0 --port 8000
```

* Параметры: `--reload` — перезагружает при изменениях.
* По умолчанию сервер слушает на `http://127.0.0.1:8000` (или 0.0.0.0:8000 как выше).

## 6. Тест запроса к эндпоинту `/dry-run`

Пример `curl` (JSON тело):

```bash
curl -sS -X POST "http://127.0.0.1:8000/dry-run" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.ozon.ru/product/...", "save_snapshot": false}' | jq
```

Пример для Wildberries:

```bash
curl -sS -X POST "http://127.0.0.1:8000/dry-run" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.wildberries.ru/catalog/4846561/detail.aspx", "save_snapshot": false}' | jq
```

## 7. Swagger / OpenAPI

После запуска открой:

```
http://127.0.0.1:8000/docs
```

Там удобно тестировать POST `/dry-run`.

---


# Советы по отладке и улучшению

* **Wildberries может грузиться медленно** — увеличь таймауты в `render_page` (параметр `timeout`) и жди селектор `h3.color_danger`.
* Если часто получать неверную цену — используй приоритетные site-пассылы (в нашем коде для Ozon и WB уже есть жёсткие селекторы).
* Для стабильности на удалённом сервере используй headless + пользовательский `user_agent` и `context.add_init_script` (уже есть в коде).
* При частых запросах/блокировках — разверни в облаке с ротацией IP либо добавь прокси.
* ЛЛМ (OpenAI) — только для генерации селекторов; можно отключать (fallback селекторы уже предусмотрены).

---

# Примеры полезных команд git

Создать ветку, закоммитить все изменения и запушить:

```bash
git checkout -b feature/api-worker-extractor
git add .
git commit -m "feat(extractor): add LLM fallback + site-specific selectors for Ozon & WB (WB slow, needs optimization)"
git push -u origin feature/api-worker-extractor
```

---

# Частые ошибки и как их чинить

* **Playwright не запускается / падает** — проверь системные зависимости (glibc, libs, fontconfig и т.п.); в контейнере используй официальные образы с браузер-зависимостями.
* **Цена неверная / много значений** — проверь `extract_by_selector` и приоритизацию селекторов; для Wildberries используй `h3[class*='color_danger']` и применяй `extract_first_price` (возвращает первое встреченное значение с ₽).
* **LLM возвращает некорректный JSON** — код содержит fallback, но можно временно экспортировать `OPENAI_API_KEY` пустым, чтобы сразу использовать встроенные селекторы.

