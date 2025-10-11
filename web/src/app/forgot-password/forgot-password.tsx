import { ShoppingCart } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"

import { ModeToggle } from "@/components/mode-toggle"
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form"
import { OTPVerificationForm } from "@/features/auth/components/otp-verification-form"
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form"
import { authAPI } from "@/lib/api"
import { handleApiError, toastHelpers } from "@/lib/error-handler"

type Step = "request" | "verify" | "reset" | "success"

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("request")
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")

  const handleEmailSubmit = async (submittedEmail: string) => {
    try {
      await authAPI.requestPasswordReset(submittedEmail)
      setEmail(submittedEmail)
      setStep("verify")
      toastHelpers.success("Код отправлен", `Проверьте email: ${submittedEmail}`)
    } catch (err) {
      handleApiError(err, "Ошибка отправки кода. Попробуйте снова.")
    }
  }

  const handleOTPSubmit = async (submittedCode: string) => {
    try {
      await authAPI.verifyResetCode(email, submittedCode)
      setCode(submittedCode)
      setStep("reset")
      toastHelpers.success("Код подтверждён", "Теперь введите новый пароль")
    } catch (err) {
      handleApiError(err, "Неверный или истекший код")
    }
  }

  const handleOTPResend = async () => {
    try {
      await authAPI.requestPasswordReset(email)
      toastHelpers.info("Код отправлен повторно", `Проверьте email: ${email}`)
    } catch (err) {
      handleApiError(err, "Ошибка повторной отправки кода")
    }
  }

  const handlePasswordReset = async (newPassword: string) => {
    try {
      await authAPI.resetPassword(email, code, newPassword)
      setStep("success")
      toastHelpers.success("Пароль изменён!", "Теперь вы можете войти с новым паролем")
    } catch (err) {
      handleApiError(err, "Ошибка сброса пароля")
    }
  }

  return (
    <div className="bg-background flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="absolute top-6 right-6">
        <ModeToggle />
      </div>
      <div className="flex w-full max-w-xs flex-col gap-6">
        <Link to="/" className="flex items-center gap-2 self-center font-medium">
          <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
            <ShoppingCart className="size-4" />
          </div>
          PriceWatch
        </Link>

        {step === "request" && <ForgotPasswordForm onSubmit={handleEmailSubmit} />}

        {step === "verify" && (
          <OTPVerificationForm
            email={email}
            onSubmit={handleOTPSubmit}
            onResend={handleOTPResend}
          />
        )}

        {step === "reset" && <ResetPasswordForm onSubmit={handlePasswordReset} />}

        {step === "success" && (
          <div className="bg-card text-card-foreground rounded-lg border p-6 shadow-sm">
            <div className="text-center">
              <h2 className="text-xl font-semibold mb-2">Пароль успешно изменен!</h2>
              <p className="text-muted-foreground mb-4">Теперь вы можете войти с новым паролем</p>
              <Link
                to="/login"
                className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center justify-center rounded-md px-8 py-2 font-medium transition-colors"
              >
                Войти
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
