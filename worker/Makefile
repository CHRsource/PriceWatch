# Makefile для форматирования и линтинга Python-кода

SRC_DIR = src

.PHONY: lint format

# Проверка стиля
lint:
	@echo "Запуск flake8..."
	flake8 $(SRC_DIR)

# Автоформатирование
format:
	@echo "Форматирование кода black + сортировка импортов isort..."
	isort $(SRC_DIR)
	black $(SRC_DIR)
