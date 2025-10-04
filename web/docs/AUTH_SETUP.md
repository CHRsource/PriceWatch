# Настройка аутентификации

## ✅ Реализовано

Полная система аутентификации с JWT токенами и моками через MSW.

### Компоненты

- **AuthContext** - контекст для управления состоянием аутентификации
- **ProtectedRoute** - компонент для защиты приватных роутов
- **API Client** - axios клиент с автоматической подстановкой JWT токенов
- **Auth Handlers (MSW)** - моки для всех auth эндпоинтов

### Реализованные endpoints (MSW)

- `POST /api/v1/auth/login` - вход в систему
- `POST /api/v1/auth/register` - регистрация
- `POST /api/v1/auth/refresh` - обновление токена
- `POST /api/v1/auth/logout` - выход

## 🔐 Тестовые данные для логина

### Credentials

- **Email:** `user@example.com`
- **Password:** `password123`

Эти данные уже заполнены в форме логина по умолчанию.

## 🚀 Использование

### 1. Запуск приложения

```bash
cd web
npm run dev
```

### 2. Логин

1. Откройте `http://localhost:5173/login`
2. Форма уже заполнена тестовыми данными
3. Нажмите кнопку "Войти"
4. После успешного входа вы будете перенаправлены на `/dashboard`

### 3. Проверка аутентификации

- JWT токен сохраняется в `sessionStorage`
- Токен автоматически добавляется ко всем API запросам
- При 401 ошибке автоматически происходит refresh токена
- Если refresh не удался, пользователь перенаправляется на `/login`

## 📁 Структура файлов

```
web/src/
├── contexts/
│   └── AuthContext.tsx          # Контекст аутентификации
├── lib/
│   └── api.ts                    # Axios клиент с JWT
├── components/
│   ├── login-form.tsx            # Форма логина
│   └── ProtectedRoute.tsx        # Защита приватных роутов
├── mocks/
│   ├── db.ts                     # Mock база данных (с паролями)
│   └── handlers/
│       └── auth.ts               # Auth handlers
└── App.tsx                       # Роутинг с защищенными роутами
```

## 🔄 Поток аутентификации

1. **Логин:**
   - Пользователь вводит email/password
   - Отправляется `POST /auth/login`
   - MSW возвращает `access_token` и `refresh_token`
   - Токены сохраняются в sessionStorage
   - Редирект на `/dashboard`

2. **Защищенные запросы:**
   - Axios автоматически добавляет `Authorization: Bearer {token}` header
   - MSW проверяет наличие токена

3. **Refresh токена:**
   - При 401 ошибке axios автоматически вызывает `/auth/refresh`
   - Получает новую пару токенов
   - Повторяет оригинальный запрос

4. **Выход:**
   - Токены удаляются из sessionStorage
   - Редирект на `/login`

## 🧪 Тестирование

### Успешный логин

```
Email: user@example.com
Password: password123
Expected: Редирект на /dashboard
```

### Неудачный логин

```
Email: wrong@example.com
Password: wrong
Expected: Ошибка "Invalid credentials"
```

### Доступ к защищенному роуту без авторизации

```
URL: /dashboard (без токена)
Expected: Редирект на /login
```

## 📝 Добавление новых пользователей

Редактируйте `web/src/mocks/db.ts`:

```typescript
// В seedData() добавьте:
this.createUser('newuser@example.com', 'newpassword', 'Europe/Moscow')
```

## 🎯 Следующие шаги

- [ ] Добавить восстановление пароля (UI готов, handlers есть)
- [ ] Добавить валидацию форм с zod
- [ ] Добавить toast уведомления
- [ ] Подключить реальный бэкенд (когда будет готов)
