# Forgot Password - Quick Start

## ✅ Готово к использованию

Forgot Password flow полностью интегрирован с mock API и готов к тестированию.

## 📁 Созданные файлы

### Компоненты форм

- `/src/components/forgot-password-form.tsx` - форма запроса кода
- `/src/components/otp-verification-form.tsx` - форма ввода 6-значного кода (переведена на русский)
- `/src/components/reset-password-form.tsx` - форма создания нового пароля

### Страницы

- `/src/app/forgot-password/forgot-password.tsx` - главная страница с логикой
- `/src/app/forgot-password/demo.tsx` - демо всех шагов одновременно
- `/src/app/forgot-password/index.tsx` - экспорт

### API

- `/src/lib/api.ts` - добавлены методы:
  - `authAPI.requestPasswordReset(email)`
  - `authAPI.verifyResetCode(email, code)`
  - `authAPI.resetPassword(email, code, newPassword)`

### Mock API

- `/src/mocks/db.ts` - добавлена логика для:
  - Генерации 6-значных кодов
  - Хранения кодов с истечением (15 минут)
  - Сброса паролей
- `/src/mocks/handlers/auth.ts` - добавлены endpoints:
  - `POST /auth/password/reset-request`
  - `POST /auth/password/verify-code`
  - `POST /auth/password/reset`

## 🚀 Как протестировать

### Вариант 1: Полный flow

1. Запустите dev сервер:

   ```bash
   cd web
   npm run dev
   ```

2. Откройте страницу логина: `http://localhost:5173/login`

3. Кликните "Забыли пароль?" (ссылка уже интегрирована)

4. Введите email: `user@example.com`

5. **Важно!** Откройте консоль браузера (F12) и найдите сообщение:

   ```
   🔑 Reset code for user@example.com: 123456
   ```

6. Введите полученный код

7. Создайте новый пароль

8. Войдите с новым паролем!

### Вариант 2: Демо всех шагов

Откройте напрямую: `http://localhost:5173/forgot-password/demo`

Вы увидите все 4 шага процесса одновременно:

- Запрос кода
- Проверка кода
- Создание пароля
- Успешное завершение

## 🔍 Как работает Mock API

### 1. Запрос кода

```typescript
await authAPI.requestPasswordReset('user@example.com')
```

Mock генерирует случайный 6-значный код и выводит в консоль:

```
📧 Password reset code sent to user@example.com: 456789
```

### 2. Проверка кода

```typescript
await authAPI.verifyResetCode('user@example.com', '456789')
```

Mock проверяет:

- ✅ Код совпадает
- ✅ Код не истек (15 минут)

### 3. Сброс пароля

```typescript
await authAPI.resetPassword('user@example.com', '456789', 'newPassword123')
```

Mock:

- Обновляет пароль в базе
- Удаляет использованный код
- Выводит: `✅ Password reset successful for user@example.com`

## 🎨 Дизайн

- ✅ Полностью на русском языке
- ✅ Современный UI с shadcn/ui
- ✅ Адаптивный дизайн
- ✅ Иконки Lucide React
- ✅ Показ/скрытие пароля
- ✅ Валидация форм

## 🔗 Интеграция с реальным API

Когда будет готов backend, нужно просто:

1. Отключить моки в `.env`:

   ```
   VITE_ENABLE_MOCKS=false
   VITE_API_URL=https://api.pricewatch.example.com/api/v1
   ```

2. Убедиться, что backend реализует endpoints:
   - `POST /api/v1/auth/password/reset-request`
   - `POST /api/v1/auth/password/verify-code` (опционально, если нужна отдельная проверка)
   - `POST /api/v1/auth/password/reset`

См. `/docs/FORGOT_PASSWORD.md` для примеров запросов.

## 📝 Тестовые данные

**Email:** `user@example.com`  
**Старый пароль:** `password123`  
**Код будет показан в консоли** после запроса

## ⚠️ Важные замечания

1. **Коды истекают через 15 минут** - это настроено в `db.ts`
2. **Один email = один активный код** - новый запрос перезаписывает старый
3. **Безопасность**: В реальном API даже если email не найден, возвращается 204 (без информации)
4. **Loading состояния** готовы, но пока не отображаются в UI (можно добавить disabled на кнопки)

## 🐛 Отладка

Все действия логируются в консоль:

- `📧` - Код отправлен
- `🔑` - Показан код для тестирования
- `✅` - Успешный сброс пароля
- `❌` - Ошибки (красным цветом в UI)

## ⏱️ Таймер повторной отправки

**Добавлен таймер обратного отсчета!**

После запроса кода пользователь должен подождать **60 секунд** перед повторной отправкой.

**Что вы увидите:**

- `Не получили код? Отправить снова через 0:45` ← во время таймера
- `Не получили код? Отправить снова` ← кликабельная ссылка после истечения
- `Не получили код? Отправка...` ← во время отправки

**Настройка:**

```tsx
<OTPVerificationForm
  email="user@example.com"
  resendTimeout={60} // изменить на 60 секунд
/>
```

Подробнее: `/web/docs/TIMER_FEATURE.md`

## 🎯 Что дальше?

Возможные улучшения (опционально):

- [x] ~~Таймер обратного отсчета для повторной отправки кода~~ ✅ Готово!
- [ ] Toast-уведомления вместо div с ошибкой
- [ ] Progress bar для многошагового процесса
- [ ] Индикаторы силы пароля
- [ ] Анимации переходов между шагами
