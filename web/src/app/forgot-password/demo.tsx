import { ShoppingCart } from "lucide-react"
import { ForgotPasswordForm } from "@/components/forgot-password-form"
import { OTPVerificationForm } from "@/components/otp-verification-form"
import { ResetPasswordForm } from "@/components/reset-password-form"

/**
 * Демо-страница для просмотра всех шагов восстановления пароля
 */
export default function ForgotPasswordDemo() {
  return (
    <div className="bg-muted min-h-screen p-6 md:p-10">
      <div className="mx-auto max-w-6xl space-y-12">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-2">
            Forgot Password Flow - Все шаги
          </h1>
          <p className="text-muted-foreground">
            Демонстрация всех шагов процесса восстановления пароля
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {/* Шаг 1: Запрос восстановления */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 justify-center">
              <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
                <ShoppingCart className="size-4" />
              </div>
              <span className="font-medium">PriceWatch</span>
            </div>
            <div className="text-center">
              <h2 className="text-lg font-semibold mb-1">Шаг 1</h2>
              <p className="text-sm text-muted-foreground">Запрос кода</p>
            </div>
            <ForgotPasswordForm
              onSubmit={(email) => console.log("Email:", email)}
            />
          </div>

          {/* Шаг 2: Подтверждение OTP */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 justify-center">
              <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
                <ShoppingCart className="size-4" />
              </div>
              <span className="font-medium">PriceWatch</span>
            </div>
            <div className="text-center">
              <h2 className="text-lg font-semibold mb-1">Шаг 2</h2>
              <p className="text-sm text-muted-foreground">
                Проверка кода
              </p>
            </div>
            <OTPVerificationForm
              email="user@example.com"
              onSubmit={(code) => console.log("Code:", code)}
              onResend={() => console.log("Resend code")}
            />
          </div>

          {/* Шаг 3: Создание нового пароля */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 justify-center">
              <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
                <ShoppingCart className="size-4" />
              </div>
              <span className="font-medium">PriceWatch</span>
            </div>
            <div className="text-center">
              <h2 className="text-lg font-semibold mb-1">Шаг 3</h2>
              <p className="text-sm text-muted-foreground">Новый пароль</p>
            </div>
            <ResetPasswordForm
              onSubmit={() => console.log("New password set")}
            />
          </div>

          {/* Шаг 4: Успех */}
          <div className="space-y-4 md:col-start-2 lg:col-start-2">
            <div className="flex items-center gap-2 justify-center">
              <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
                <ShoppingCart className="size-4" />
              </div>
              <span className="font-medium">PriceWatch</span>
            </div>
            <div className="text-center">
              <h2 className="text-lg font-semibold mb-1">Шаг 4</h2>
              <p className="text-sm text-muted-foreground">Завершение</p>
            </div>
            <div className="bg-card text-card-foreground rounded-lg border p-6 shadow-sm">
              <div className="text-center">
                <h2 className="text-xl font-semibold mb-2">
                  Пароль успешно изменен!
                </h2>
                <p className="text-muted-foreground mb-4">
                  Теперь вы можете войти с новым паролем
                </p>
                <a
                  href="/login"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center justify-center rounded-md px-8 py-2 font-medium transition-colors"
                >
                  Войти
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg border p-6 shadow-sm">
          <h3 className="font-semibold mb-3">Информация о компонентах</h3>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              <strong>ForgotPasswordForm:</strong>{" "}
              <code className="bg-muted px-1.5 py-0.5 rounded">
                /components/forgot-password-form.tsx
              </code>
            </p>
            <p>
              <strong>OTPVerificationForm:</strong>{" "}
              <code className="bg-muted px-1.5 py-0.5 rounded">
                /components/otp-verification-form.tsx
              </code>
            </p>
            <p>
              <strong>ResetPasswordForm:</strong>{" "}
              <code className="bg-muted px-1.5 py-0.5 rounded">
                /components/reset-password-form.tsx
              </code>
            </p>
            <p>
              <strong>Главная страница:</strong>{" "}
              <code className="bg-muted px-1.5 py-0.5 rounded">
                /app/forgot-password/forgot-password.tsx
              </code>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
