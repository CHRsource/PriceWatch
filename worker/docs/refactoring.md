# Настройка авто-рефакторинга и линтинга (Windows + macOS/Linux)

## 1. Переход в рабочую директорию

```bash
cd worker
```

---

## 2. Создание и активация виртуального окружения

### macOS / Linux / Git Bash:

```bash
python3 -m venv venv
source venv/bin/activate
```

### Windows (PowerShell):

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

> ⚠️ В классическом `cmd` на Windows активация: `.\venv\Scripts\activate.bat`

---

## 3. Обновление pip

```bash
python -m pip install --upgrade pip
```

---

## 4. Установка зависимостей

### Runtime:

```bash
pip install -r requirements.txt
```

### Dev (для линтинга и автоформатирования):

```bash
pip install -r requirements-dev.txt
```

или по отдельности:

```bash
pip install pre-commit flake8 black isort
```

---

## 5. Pre-commit hooks (только для ручного запуска)

> В этой конфигурации хуки **не будут срабатывать автоматически** при коммите. Их можно запускать вручную командой:

```bash
pre-commit run --all-files
```

Если хочешь установить pre-commit для ручного использования:

```bash
pre-commit install --hook-type manual
```

---

## 6. Makefile (только для macOS/Linux/Git Bash)

```make
install:
	python3 -m venv venv
	source venv/bin/activate && pip install -r requirements.txt

install-dev:
	source venv/bin/activate && pip install -r requirements-dev.txt

precommit-run-all:
	source venv/bin/activate && pre-commit run --all-files

format:
	source venv/bin/activate && black src && isort src

lint:
	source venv/bin/activate && flake8 src
```

> Здесь `precommit-run-all` запускается **только вручную**, не автоматически при `git commit`.

---

## 7. Windows PowerShell альтернативы Makefile

```powershell
# установка зависимостей
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install -r requirements-dev.txt

# ручной запуск pre-commit
pre-commit run --all-files

# автоформатирование
black src
isort src

# линтинг
flake8 src
```

> Для Windows `make` обычно не используется, проще запускать команды напрямую через PowerShell или Git Bash.

---

## 8. Настройки Black и flake8

```ini
# setup.cfg
[flake8]
max-line-length = 88
extend-ignore = E203  # если используешь black
```

---

## 9. Частые flake8 ошибки и как исправлять

* **E501** — line too long → форматируй через `black`.
* **E722** — do not use bare `except` → `except Exception:`.
* **F401** — 'imported but unused' → удали неиспользуемые импорты.

Пример:

```python
try:
    ...
except Exception as exc:
    pass
```

---

## 10. Быстрый workflow

```bash
# macOS / Linux / Git Bash
make format
make lint
git add . && git commit -m "chore: format code and apply linters"

# Windows PowerShell
.\venv\Scripts\Activate.ps1
black src
isort src
flake8 src
git add . ; git commit -m "chore: format code and apply linters"
```
