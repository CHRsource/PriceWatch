# PriceWatch API

REST API для мониторинга цен и наличия товаров на маркетплейсах.

## 🚀 Быстрый старт

### Предварительные требования

- Node.js >= 18
- PostgreSQL >= 14
- npm или yarn

### Установка

1. Установите зависимости:
```bash
npm install
```

2. Создайте файл `.env` на основе `.env.example`:
```bash
cp .env.example .env
```

3. Настройте переменные окружения в `.env`:
   - Укажите параметры подключения к PostgreSQL
   - Установите секретный ключ для JWT
   - Настройте другие параметры по необходимости

4. Запустите приложение в режиме разработки:
```bash
npm run start:dev
```

API будет доступен по адресу: `http://localhost:3000`

Swagger документация: `http://localhost:3000/api/docs`

## 📚 Документация

- **API спецификация**: `/docs/api.md` - полное описание всех эндпоинтов
- **План разработки**: `docs/TASK.md` - текущее состояние и задачи
- **Swagger UI**: `http://localhost:3000/api/docs` - интерактивная документация

## 🏗️ Архитектура

Проект построен на NestJS с использованием чистой архитектуры:

```
src/
├── main.ts              # Точка входа
├── app.module.ts        # Корневой модуль
├── common/              # Общие компоненты
│   ├── decorators/
│   ├── dto/
│   ├── entities/
│   ├── enums/
│   ├── filters/
│   ├── guards/
│   ├── interceptors/
│   ├── pipes/
│   └── types/
└── modules/             # Feature модули
    ├── auth/            # Аутентификация
    ├── user/            # Пользователи
    ├── watch-item/      # Наблюдения
    ├── notification/    # Уведомления
    ├── source/          # Источники данных
    ├── job/             # Задания
    ├── extractor/       # Извлечение данных
    ├── health/          # Здоровье системы
    └── admin/           # Администрирование
```

## 🛠️ Команды разработки

```bash
# Разработка
npm run start:dev        # Запуск с hot-reload

# Сборка
npm run build            # Компиляция TypeScript

# Продакшн
npm run start:prod       # Запуск продакшн версии

# Качество кода
npm run lint             # Проверка ESLint
npm run format           # Форматирование Prettier

# Тестирование
npm run test             # Unit тесты
npm run test:watch       # Тесты в watch режиме
npm run test:cov         # Покрытие тестами
npm run test:e2e         # E2E тесты
```

## 📋 Текущее состояние

### ✅ Реализовано

- Базовая структура проекта
- Настройка NestJS, TypeORM, Swagger
- Общие типы и перечисления
- Модуль аутентификации (частично):
  - DTOs для всех операций
  - Entities (User, RefreshToken, PasswordReset)
  - Заглушки для controller, service, strategy

### 🚧 В разработке

См. `docs/TASK.md` для детального плана разработки.

Приоритетные задачи:
1. Завершить модуль аутентификации
2. Реализовать модуль пользователей
3. Реализовать модуль наблюдений (watch-items)
4. Реализовать модуль уведомлений

## 🔐 Аутентификация

API использует JWT токены для аутентификации:

1. Получите токен через `/api/v1/auth/login`
2. Используйте токен в заголовке: `Authorization: Bearer <token>`
3. Обновляйте токен через `/api/v1/auth/refresh`

## 🗄️ База данных

Проект использует TypeORM с PostgreSQL.

### Миграции

```bash
# Создать миграцию
npm run migration:create -- -n MigrationName

# Запустить миграции
npm run migration:run

# Откатить миграцию
npm run migration:revert
```

### Синхронизация схемы (только для разработки)

В режиме разработки TypeORM автоматически синхронизирует схему БД с entities.

⚠️ **Важно**: В продакшене используйте миграции!

## 🌐 API Endpoints

Базовый путь: `/api/v1`

### Аутентификация
- `POST /auth/register` - Регистрация
- `POST /auth/login` - Вход
- `POST /auth/refresh` - Обновление токена
- `POST /auth/logout` - Выход

### Пользователи
- `GET /me` - Профиль пользователя
- `PATCH /me` - Обновление профиля
- `DELETE /me` - Удаление аккаунта

### Наблюдения
- `GET /watch-items` - Список наблюдений
- `POST /watch-items` - Создание наблюдения
- `GET /watch-items/:id` - Детали наблюдения
- `PATCH /watch-items/:id` - Обновление
- `DELETE /watch-items/:id` - Удаление

Полный список эндпоинтов см. в `/docs/api.md`

## 🧪 Тестирование

```bash
# Unit тесты
npm run test

# E2E тесты
npm run test:e2e

# Покрытие
npm run test:cov
```

## 📦 Зависимости

### Основные
- **NestJS** - фреймворк
- **TypeORM** - ORM для работы с БД
- **PostgreSQL** - база данных
- **Passport & JWT** - аутентификация
- **Swagger** - документация API
- **class-validator** - валидация DTO
- **bcrypt** - хеширование паролей

### Планируемые
- **Bull** - очереди заданий
- **Redis** - кеш и брокер сообщений
- **Playwright** - парсинг веб-страниц
- **AWS SDK** - хранение снимков в S3

## 🤝 Участие в разработке

1. Изучите `docs/TASK.md` для понимания текущих задач
2. Выберите задачу из списка приоритетов
3. Изучите соответствующий раздел в `/docs/api.md`
4. Следуйте существующим паттернам кода (модуль `auth` - эталонный пример)
5. Добавьте Swagger документацию
6. Протестируйте через `/api/docs`
7. Обновите `docs/TASK.md`, отметив выполненные задачи

## 📝 Лицензия

ISC

## 👥 Команда

PriceWatch Team
