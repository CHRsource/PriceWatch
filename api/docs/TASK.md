# PriceWatch API - План разработки

> Этот документ описывает текущее состояние разработки API и задачи для команды.
> 
> **Документация API:** [`/docs/api.md`](../../docs/api.md)

## 📊 Общий прогресс

- [x] Базовая структура проекта
- [x] Модуль аутентификации (полностью)
- [x] Модуль пользователей
- [x] Модуль наблюдений (watch-items)
- [x] Модуль уведомлений
- [x] Модуль источников
- [x] Модуль извлечения данных
- [x] Модуль заданий
- [x] Модуль здоровья системы
- [x] Модуль администрирования

---

## ✅ Что уже реализовано

### 1. Базовая инфраструктура

- [x] `src/main.ts` - точка входа с Swagger на `/api/docs`
- [x] `src/app.module.ts` - корневой модуль
- [x] TypeORM интеграция (PostgreSQL)
- [x] Глобальный префикс `/api/v1`
- [x] Валидация через class-validator
- [x] Swagger документация
- [x] Dockerfile для продакшена
- [x] `.env.example` с переменными окружения

### 2. Общие компоненты

**Расположение:** `src/common/`

- [x] `types/index.ts` - TypeScript интерфейсы
- [x] `enums/index.ts` - перечисления
- [x] `guards/jwt-auth.guard.ts` - JWT guard

### 3. Модуль аутентификации ✅ (ПОЛНОСТЬЮ ГОТОВ)

**Расположение:** `src/modules/auth/`

- [x] `auth.module.ts` - конфигурация модуля
- [x] `auth.controller.ts` - все эндпоинты с Swagger
- [x] `auth.service.ts` - полная бизнес-логика
- [x] `strategies/jwt.strategy.ts` - JWT стратегия
- [x] DTOs:
  - [x] `dto/register.dto.ts`
  - [x] `dto/login.dto.ts`
  - [x] `dto/refresh-token.dto.ts`
  - [x] `dto/password-reset-request.dto.ts`
  - [x] `dto/password-reset.dto.ts`
- [x] Entities:
  - [x] `entities/refresh-token.entity.ts`
  - [x] `entities/password-reset.entity.ts`

**Реализованные эндпоинты:**
- [x] `POST /auth/register` - регистрация
- [x] `POST /auth/login` - вход
- [x] `POST /auth/refresh` - обновление токена
- [x] `POST /auth/logout` - выход
- [x] `POST /auth/password/reset-request` - запрос сброса пароля
- [x] `POST /auth/password/reset` - сброс пароля

### 4. Модуль пользователей (выполнено)

**Расположение:** `src/modules/user/`

- [x] `entities/user.entity.ts` - сущность пользователя
- [x] `user.module.ts` - модуль с контроллером/сервисом и репозиториями
- [x] `user.controller.ts` - `GET/PATCH/DELETE /me` + JWT guard + Swagger
- [x] `user.service.ts` - `getProfile`, `updateProfile`, `deleteAccount`
- [x] DTOs: `update-profile.dto.ts`, `user-response.dto.ts`

Примечание: удаление аккаунта реализовано как мягкое (soft delete) — установка `is_active=false` с ревоком refresh-токенов.

---

## 🎯 Приоритетные задачи

### Приоритет 1: Завершить модуль пользователей

**Документация:** [`/docs/api.md`](../../docs/api.md) - раздел "Аутентификация и профиль"

**Расположение:** `src/modules/user/`

#### Задачи:

- [x] Создать `user.controller.ts`
  - [x] `GET /me` - получение профиля
  - [x] `PATCH /me` - обновление профиля
  - [x] `DELETE /me` - мягкое удаление аккаунта (soft delete)
  
- [x] Создать `user.service.ts`
  - [x] `getProfile(userId)` - получение профиля с квотами
  - [x] `updateProfile(userId, data)` - обновление timezone, name
  - [x] `deleteAccount(userId)` - деактивация аккаунта и ревок токенов
  
- [x] Создать DTOs
  - [x] `dto/update-profile.dto.ts`
  - [x] `dto/user-response.dto.ts`

**Пример структуры:**
```typescript
// user.controller.ts
@Controller('me')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class UserController {
  @Get()
  async getProfile(@Request() req) { ... }
  
  @Patch()
  async updateProfile(@Request() req, @Body() dto: UpdateProfileDto) { ... }
  
  @Delete()
  async deleteAccount(@Request() req) { ... }
}
```

---

### Приоритет 2: Модуль наблюдений (watch-items)

**Документация:** [`/docs/api.md`](../../docs/api.md) - раздел "Наблюдения (watch-items)"

**Расположение:** `src/modules/watch-item/`

#### Структура:
```
watch-item/
├── watch-item.module.ts
├── watch-item.controller.ts
├── watch-item.service.ts
├── entities/
│   ├── watch-item.entity.ts
│   ├── price-history.entity.ts
│   └── snapshot.entity.ts
└── dto/
    ├── create-watch-item.dto.ts
    ├── update-watch-item.dto.ts
    ├── watch-item-response.dto.ts
    └── price-history-query.dto.ts
```

#### Задачи:

- [x] Создать entities
  - [x] `watch-item.entity.ts` - основная сущность наблюдения
  - [x] `price-history.entity.ts` - история цен
  - [x] `snapshot.entity.ts` - снимки страниц
  
- [x] Создать DTOs
  - [x] `create-watch-item.dto.ts` - создание наблюдения
  - [x] `update-watch-item.dto.ts` - обновление порогов/статуса
  - [x] `watch-item-response.dto.ts` - формат ответа
  - [x] `price-history-query.dto.ts` - параметры запроса истории
  
- [x] Реализовать service
  - [x] `create()` - создание наблюдения
  - [x] `findAll()` - список с пагинацией и фильтрами
  - [x] `findOne()` - детали наблюдения
  - [x] `update()` - обновление
  - [x] `remove()` - удаление
  - [x] `manualCheck()` - ручная проверка
  - [x] `getHistory()` - история цен
  - [x] `getSnapshots()` - список снимков
  
- [x] Реализовать controller
  - [x] `GET /watch-items` - список
  - [x] `POST /watch-items` - создание
  - [x] `GET /watch-items/:id` - детали
  - [x] `PATCH /watch-items/:id` - обновление
  - [x] `DELETE /watch-items/:id` - удаление
  - [x] `POST /watch-items/:id/check` - ручная проверка
  - [x] `GET /watch-items/:id/history` - история
  - [x] `GET /watch-items/:id/snapshots` - снимки
  - [x] `GET /watch-items/:id/snapshots/:snapshotId` - получение снимка

**Важные детали:**
- Поддержка пагинации (`limit`, `offset`)
- Фильтры по `domain`, `type`, `status`
- Сортировка (`sort=created_at:desc`)
- Идемпотентность через `Idempotency-Key`

---

### Приоритет 3: Модуль уведомлений ✅ (ГОТОВ)

**Документация:** [`/docs/api.md`](../../docs/api.md) - раздел "Уведомления и каналы"

**Расположение:** `src/modules/notification/`

#### Структура:
```
notification/
├── notification.module.ts
├── notification.controller.ts
├── notification.service.ts
├── entities/
│   ├── notification.entity.ts
│   └── notification-preferences.entity.ts
└── dto/
    ├── notification-preferences.dto.ts
    └── update-preferences.dto.ts
```

#### Задачи:

- [x] Создать entities
  - [x] `notification.entity.ts` - уведомления
  - [x] `notification-preferences.entity.ts` - настройки пользователя
  
- [x] Создать DTOs
  - [x] `notification-preferences.dto.ts`
  - [x] `update-preferences.dto.ts`
  - [x] `verify-email.dto.ts`
  - [x] `confirm-email.dto.ts`
  
- [x] Реализовать service
  - [x] `findAll()` - список уведомлений
  - [x] `getPreferences()` - получение настроек
  - [x] `updatePreferences()` - обновление настроек
  - [x] `sendTest()` - тестовое уведомление
  - [x] `verifyEmail()` - отправка кода подтверждения
  - [x] `confirmEmail()` - подтверждение email
  
- [x] Реализовать controller
  - [x] `GET /notifications` - список
  - [x] `GET /notifications/prefs` - настройки
  - [x] `PATCH /notifications/prefs` - обновление настроек
  - [x] `POST /notifications/test` - тест
  - [x] `POST /notifications/email/verify` - верификация
  - [x] `POST /notifications/email/confirm` - подтверждение

---

### Приоритет 4: Модуль источников (sources)

**Документация:** [`/docs/api.md`](../../docs/api.md) - раздел "Источники/правила извлечения"

**Расположение:** `src/modules/source/`

#### Задачи:

- [x] Создать entities
  - [x] `source.entity.ts` - конфигурация домена
  
- [x] Реализовать service
  - [x] `findAll()` - список поддерживаемых доменов
  - [x] `findOne()` - детали домена
  
- [x] Реализовать controller
  - [x] `GET /sources` - список доменов
  - [x] `GET /sources/:domain` - детали

**Поддерживаемые домены на старте:**
- `ozon.ru`
- `wildberries.ru`

---

### Приоритет 5: Модуль извлечения данных (extractor)

**Документация:** [`/docs/api.md`](../../docs/api.md) - раздел "Источники/правила извлечения"

**Расположение:** `src/modules/extractor/`

#### Задачи:

- [x] Реализовать service
  - [x] `dryRun()` - тестовый парсинг с Playwright + LLM
  
- [x] Реализовать controller
  - [x] `POST /extractor/dry-run` - сухой прогон

**Технологии:**
- Playwright для рендеринга страниц
- LLM для определения селекторов
- Работает только для `ozon.ru` и `wildberries.ru`

---

### Приоритет 6: Модуль заданий (jobs)

**Документация:** [`/docs/api.md`](../../docs/api.md) - раздел "Задания и очереди"

**Расположение:** `src/modules/job/`

#### Задачи:

- [x] Создать entities
  - [x] `job.entity.ts` - задания
  
- [x] Реализовать service
  - [x] `findAll()` - список заданий с фильтрами
  - [x] `findOne()` - детали задания
  
- [x] Реализовать controller
  - [x] `GET /jobs` - список
  - [x] `GET /jobs/:id` - детали

**Типы заданий:**
- `check` - проверка цены
- `notify` - отправка уведомления
- `housekeeping` - очистка данных

---

### Приоритет 7: Модуль здоровья (health)

**Документация:** [`/docs/api.md`](../../docs/api.md) - раздел "Системное состояние"

**Расположение:** `src/modules/health/`

#### Задачи:

- [ ] Реализовать controller
  - [ ] `GET /health` - простая проверка
  - [ ] `GET /ready` - готовность (БД, Redis)
  - [ ] `GET /metrics` - метрики Prometheus

**Используйте:** `@nestjs/terminus` для health checks

---

### Приоритет 8: Модуль администрирования (admin)

**Документация:** [`/docs/api.md`](../../docs/api.md) - раздел "Администрирование"

**Расположение:** `src/modules/admin/`

#### Задачи:

- [ ] Создать guard для проверки роли admin
- [ ] Реализовать service
  - [ ] `getDomains()` - сводка по доменам
  - [ ] `disableDomain()` - отключение домена
  - [ ] `getQueues()` - состояние очередей
  - [ ] `updateSource()` - обновление правил
  - [ ] `getAudit()` - журнал аудита
  
- [ ] Реализовать controller
  - [ ] `GET /admin/domains`
  - [ ] `POST /admin/domains/:domain/disable`
  - [ ] `GET /admin/queues`
  - [ ] `POST /admin/sources/:domain`
  - [ ] `GET /admin/audit`

**Важно:** Все эндпоинты требуют роль `admin`

---

## 📁 Структура проекта

```
api/
├── src/
│   ├── main.ts                    # ✅ Точка входа
│   ├── app.module.ts              # ✅ Корневой модуль
│   ├── common/                    # ✅ Общие компоненты
│   │   ├── decorators/
│   │   ├── dto/
│   │   ├── entities/
│   │   ├── enums/                 # ✅
│   │   ├── filters/
│   │   ├── guards/                # ✅ jwt-auth.guard.ts
│   │   ├── interceptors/
│   │   ├── pipes/
│   │   └── types/                 # ✅
│   ├── config/
│   └── modules/
│       ├── auth/                  # ✅ ГОТОВ
│       ├── user/                  # ✅ Готов
│       ├── watch-item/            # ✅ Готов
│       ├── notification/          # ❌ TODO
│       ├── source/                # ❌ TODO
│       ├── job/                   # ❌ TODO
│       ├── extractor/             # ❌ TODO
│       ├── health/                # ❌ TODO
│       └── admin/                 # ❌ TODO
├── docs/
│   └── TASK.md                    # 📋 Этот файл
├── Dockerfile                     # ✅ Multi-stage build
├── .dockerignore                  # ✅
├── .env.example                   # ✅
├── package.json
└── README.md                      # ✅
```

---

## 🎯 Рекомендации по разработке

### Архитектурные принципы

1. **Модульность** - каждый модуль независим
2. **Чистая архитектура** - Controller → Service → Repository
3. **DTOs** - валидация всех входных данных
4. **Entities** - TypeORM сущности для БД
5. **Swagger** - документация всех эндпоинтов

### Шаблон модуля

```typescript
// module.module.ts
@Module({
  imports: [TypeOrmModule.forFeature([Entity])],
  controllers: [ModuleController],
  providers: [ModuleService],
  exports: [ModuleService],
})
export class ModuleModule {}

// module.controller.ts
@ApiTags('Module Name')
@Controller('endpoint')
export class ModuleController {
  constructor(private readonly service: ModuleService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get items' })
  async findAll() {
    return this.service.findAll();
  }
}

// module.service.ts
@Injectable()
export class ModuleService {
  constructor(
    @InjectRepository(Entity)
    private readonly repository: Repository<Entity>,
  ) {}

  async findAll() {
    return this.repository.find();
  }
}
```

### Пример DTO с валидацией

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateDto {
  @ApiProperty({ description: 'Name', example: 'Example' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Description', required: false })
  @IsString()
  @IsOptional()
  description?: string;
}
```

---

## 🔧 Команды для разработки

```bash
# Установка
npm install

# Разработка
npm run start:dev

# Сборка
npm run build

# Продакшн
npm run start:prod

# Линтинг
npm run lint

# Тесты
npm run test
npm run test:e2e
npm run test:cov

# Docker
docker build -t pricewatch-api .
docker run -p 3000:3000 pricewatch-api
```

---

## 📚 Полезные ссылки

- **API документация**: [`/docs/api.md`](../../docs/api.md)
- **NestJS**: https://docs.nestjs.com/
- **TypeORM**: https://typeorm.io/
- **Swagger**: https://swagger.io/
- **class-validator**: https://github.com/typestack/class-validator

---

## 👥 Для разработчиков

### Как начать работу:

1. Выберите задачу из списка приоритетов
2. Отметьте задачу как "в процессе" (добавьте 🚧)
3. Изучите соответствующий раздел в [`/docs/api.md`](../../docs/api.md)
4. Следуйте шаблонам из модуля `auth` (эталонный пример)
5. Добавьте Swagger документацию
6. Протестируйте через `/api/docs`
7. Отметьте задачу как выполненную ✅

### Правила:

- Следуйте существующим паттернам кода
- Используйте TypeScript строго
- Все эндпоинты должны иметь Swagger документацию
- DTOs для всех входных данных
- Обработка ошибок через exceptions
- Логирование важных операций

---

**Последнее обновление:** 31.10.2025
