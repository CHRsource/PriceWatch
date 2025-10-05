import { ShoppingCart } from "lucide-react"
import { useState } from "react"

import { ForgotPasswordForm } from "@/components/forgot-password-form"
import { ModeToggle } from "@/components/mode-toggle"
import { OTPVerificationForm } from "@/components/otp-verification-form"
import { ResetPasswordForm } from "@/components/reset-password-form"
import { authAPI } from "@/lib/api"

type Step = "request" | "verify" | "reset" | "success"

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("request")
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [error, setError] = useState("")

  const handleEmailSubmit = async (submittedEmail: string) => {
    setError("")
    try {
      await authAPI.requestPasswordReset(submittedEmail)
      setEmail(submittedEmail)
      setStep("verify")
    } catch (err) {
      setError("Ошибка отправки кода. Попробуйте снова.")
      console.error("Reset request error:", err)
    }
  }

  const handleOTPSubmit = async (submittedCode: string) => {
    setError("")
    try {
      await authAPI.verifyResetCode(email, submittedCode)
      setCode(submittedCode)
      setStep("reset")
    } catch (err) {
      setError("Неверный или истекший код")
      console.error("Code verification error:", err)
    }
  }

  const handleOTPResend = async () => {
    setError("")
    try {
      await authAPI.requestPasswordReset(email)
      console.log("Code resent to:", email)
    } catch (err) {
      setError("Ошибка повторной отправки кода")
      console.error("Resend error:", err)
    }
  }

  const handlePasswordReset = async (newPassword: string) => {
    setError("")
    try {
      await authAPI.resetPassword(email, code, newPassword)
      setStep("success")
    } catch (err) {
      setError("Ошибка сброса пароля")
      console.error("Password reset error:", err)
    }
  }

  return (
    <div className="bg-background flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="absolute top-6 right-6">
        <ModeToggle />
      </div>
      <div className="flex w-full max-w-xs flex-col gap-6">
        <a href="/" className="flex items-center gap-2 self-center font-medium">
          <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
            <ShoppingCart className="size-4" />
          </div>
          PriceWatch
        </a>

        {error && (
          <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive text-center">
            {error}
          </div>
        )}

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
              <a
                href="/login"
                className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center justify-center rounded-md px-8 py-2 font-medium transition-colors"
              >
                Войти
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
