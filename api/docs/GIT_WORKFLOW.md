# Git Workflow - Инструкция для команды

> Этот документ описывает правила работы с Git в проекте PriceWatch

## 🌿 Работа с ветками

### Правило №1: НЕ пушить напрямую в main

❌ **НЕПРАВИЛЬНО:**

```bash
git add .
git commit -m "changes"
git push origin main  # ← НИКОГДА ТАК НЕ ДЕЛАТЬ!
```

✅ **ПРАВИЛЬНО:**

```bash
# Создать feature-ветку
git checkout -b feature/my-feature
git add .
git commit -m "feat: описание изменений"
git push origin feature/my-feature
```

---

## 📋 Пошаговая инструкция

### Шаг 1: Создание ветки

Перед началом работы создайте новую ветку от `main`:

```bash
# Убедитесь, что вы на main
git checkout main

# Получите последние изменения
git pull origin main

# Создайте новую ветку
git checkout -b feature/название-задачи
```

### Именование веток

Используйте префиксы:

- `feature/` - новая функциональность
- `fix/` - исправление бага
- `docs/` - документация
- `refactor/` - рефакторинг
- `test/` - тесты

**Примеры:**

- `feature/user-profile-endpoints`
- `feature/watch-items-crud`
- `fix/auth-token-validation`
- `docs/api-documentation-update`

---

### Шаг 2: Работа над задачей

Делайте коммиты по логическим блокам:

```bash
# Добавить файлы
git add путь/к/файлам

# Сделать коммит
git commit -m "тип: описание изменений"
```

### Типы коммитов

- `feat:` - новая функциональность
- `fix:` - исправление бага
- `docs:` - документация
- `style:` - форматирование кода
- `refactor:` - рефакторинг
- `test:` - тесты
- `chore:` - вспомогательные задачи

**Примеры хороших коммитов:**

```bash
git commit -m "feat(auth): добавлен эндпоинт регистрации пользователя"
git commit -m "feat(watch-items): реализован CRUD для наблюдений"
git commit -m "fix(auth): исправлена валидация JWT токена"
git commit -m "docs: обновлена документация API"
git commit -m "chore: добавлены переменные окружения"
```

---

### Шаг 3: Пуш ветки

После завершения работы запушьте ветку:

```bash
# Первый пуш ветки
git push -u origin feature/название-задачи

# Последующие пуши
git push
```

---

### Шаг 4: Создание Merge Request

После пуша GitLab покажет ссылку для создания MR:

```
remote: To create a merge request for feature/my-feature, visit:
remote:   https://gitlab.com/Qwinty/PriceWatch/-/merge_requests/new?...
```

1. Перейдите по ссылке
2. Заполните описание MR:
   - Что сделано
   - Ссылки на задачи
   - Скриншоты (если применимо)
3. Назначьте ревьюера
4. Создайте MR

---

## 📝 Пример реального workflow

### Задача: Реализовать модуль пользователей

```bash
# 1. Создать ветку
git checkout main
git pull origin main
git checkout -b feature/user-module-implementation

# 2. Создать структуру
# ... создаем файлы ...

# 3. Коммит структуры
git add api/src/modules/user/
git commit -m "feat(user): создана структура модуля

- user.module.ts
- user.controller.ts
- user.service.ts
- DTOs для профиля"

# 4. Реализовать функционал
# ... пишем код ...

# 5. Коммит реализации
git add api/src/modules/user/
git commit -m "feat(user): реализованы эндпоинты профиля

- GET /me - получение профиля
- PATCH /me - обновление профиля
- DELETE /me - удаление аккаунта

Добавлена полная Swagger документация"

# 6. Запушить
git push -u origin feature/user-module-implementation

# 7. Создать MR в GitLab
```

---

## 🔄 Синхронизация с main

Если `main` обновился во время вашей работы:

```bash
# Получить изменения из main
git checkout main
git pull origin main

# Вернуться в свою ветку
git checkout feature/my-feature

# Влить изменения из main
git merge main

# Или использовать rebase (предпочтительно)
git rebase main

# Запушить обновленную ветку
git push --force-with-lease
```

---

## ✅ Чеклист перед пушем

Перед тем как запушить ветку, убедитесь:

- [ ] Код компилируется без ошибок
- [ ] Все новые эндпоинты задокументированы в Swagger
- [ ] Добавлены необходимые DTOs с валидацией
- [ ] Обработаны ошибки
- [ ] Обновлен `docs/TASK.md` (отмечены выполненные задачи)
- [ ] Коммиты имеют понятные сообщения
- [ ] Ветка имеет осмысленное название

---

## 🎯 Пример из проекта

### Ветка: `feature/api-auth-module-implementation`

Эта ветка - **эталонный пример** правильного workflow:

#### Коммиты

1. `chore: инициализация NestJS проекта для API`
   - package.json, tsconfig.json, nest-cli.json

2. `feat: базовая структура API с Swagger`
   - main.ts, app.module.ts, types, enums

3. `feat: добавлена сущность User и базовый модуль`
   - user.entity.ts, user.module.ts

4. `feat(auth): добавлены DTOs и entities для аутентификации`
   - Все DTOs с валидацией
   - RefreshToken и PasswordReset entities

5. `feat(auth): реализован AuthService с полной бизнес-логикой`
   - auth.service.ts с всеми методами
   - JWT Strategy
   - Guards

6. `feat(auth): реализован AuthController со всеми эндпоинтами`
   - Все эндпоинты с Swagger документацией
   - auth.module.ts с конфигурацией

7. `feat: добавлены заглушки для остальных модулей`
   - Модули с TODO комментариями

8. `chore: добавлен Docker и конфигурация окружения`
   - Dockerfile, .dockerignore, .env.example

9. `docs: добавлена полная документация проекта`
   - docs/TASK.md, README.md

10. `feat: добавлены общие компоненты и конфигурация`
    - Common DTOs, entities, filters, configs

**Результат:** Чистая история коммитов, легко ревьюить, понятно что сделано.

---

## 🚫 Частые ошибки

### ❌ Ошибка 1: Пуш в main

```bash
git push origin main  # НЕПРАВИЛЬНО!
```

**Решение:** Всегда работайте в feature-ветках!

### ❌ Ошибка 2: Один большой коммит

```bash
git add .
git commit -m "сделал все"  # НЕПРАВИЛЬНО!
```

**Решение:** Делите работу на логические коммиты.

### ❌ Ошибка 3: Непонятные сообщения

```bash
git commit -m "fix"  # НЕПРАВИЛЬНО!
git commit -m "update"  # НЕПРАВИЛЬНО!
```

**Решение:** Пишите понятные сообщения с префиксами.

---

## 📚 Полезные команды

```bash
# Посмотреть статус
git status

# Посмотреть историю
git log --oneline --graph -10

# Посмотреть изменения
git diff

# Отменить изменения в файле
git checkout -- путь/к/файлу

# Отменить последний коммит (но сохранить изменения)
git reset --soft HEAD~1

# Посмотреть все ветки
git branch -a

# Удалить локальную ветку
git branch -d feature/my-feature

# Обновить список веток с remote
git fetch --prune
```

---

## 🎓 Для новичков

Если вы впервые работаете с Git:

1. Изучите основы: <https://git-scm.com/book/ru/v2>
2. Посмотрите пример ветки `feature/api-auth-module-implementation`
3. Начните с простой задачи
4. Не бойтесь спрашивать у команды!

---

## 🆘 Помощь

Если что-то пошло не так:

1. **НЕ ПАНИКУЙТЕ!** Git позволяет откатить почти любые изменения
2. Спросите у команды в чате
3. Используйте `git reflog` для поиска потерянных коммитов

---

**Последнее обновление:** 13.10.2025
