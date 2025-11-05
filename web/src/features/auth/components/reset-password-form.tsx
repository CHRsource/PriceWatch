import { Eye, EyeOff } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"

const RESEND_TIMEOUT = 60 // секунды

export function ResetPasswordForm({
  email,
  onSubmit,
  onResend,
  resendTimeout = RESEND_TIMEOUT,
  ...props
}: Omit<React.ComponentProps<typeof Card>, "onSubmit"> & {
  email?: string
  onSubmit?: (code: string, password: string) => void | Promise<void>
  onResend?: () => void | Promise<void>
  resendTimeout?: number
}) {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string>("")
  const [countdown, setCountdown] = useState(resendTimeout)
  const [isResending, setIsResending] = useState(false)

  // Перезапустить таймер при изменении email (новый запрос кода)
  useEffect(() => {
    setCountdown(resendTimeout)
  }, [email, resendTimeout])

  useEffect(() => {
    if (countdown <= 0) return

    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [countdown])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const code = formData.get("code") as string
    const password = formData.get("password") as string
    const confirmPassword = formData.get("confirmPassword") as string

    if (password !== confirmPassword) {
      setPasswordError("Пароли не совпадают")
      return
    }

    setPasswordError("")
    await onSubmit?.(code, password)
  }

  const handleResend = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (countdown > 0 || isResending) return

    setIsResending(true)
    try {
      await onResend?.()
      setCountdown(resendTimeout)
    } finally {
      setIsResending(false)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  return (
    <Card {...props}>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">Сброс пароля</CardTitle>
        <CardDescription>
          Введите код из email {email && `(${email})`} и новый пароль
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="code">Код подтверждения</FieldLabel>
              <InputOTP maxLength={6} id="code" name="code" required>
                <InputOTPGroup className="gap-2.5 *:data-[slot=input-otp-slot]:rounded-md *:data-[slot=input-otp-slot]:border">
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                  <InputOTPSlot index={3} />
                  <InputOTPSlot index={4} />
                  <InputOTPSlot index={5} />
                </InputOTPGroup>
              </InputOTP>
              <FieldDescription className="text-center">
                Не получили код?{" "}
                {countdown > 0 ? (
                  <span className="text-muted-foreground">
                    Отправить снова через {formatTime(countdown)}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={isResending}
                    className="underline hover:no-underline disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isResending ? "Отправка..." : "Отправить снова"}
                  </button>
                )}
              </FieldDescription>
            </Field>
            <Field data-invalid={!!passwordError || undefined}>
              <FieldLabel htmlFor="password">Новый пароль</FieldLabel>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  required
                  minLength={8}
                  aria-invalid={!!passwordError}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <FieldDescription>Минимум 8 символов</FieldDescription>
            </Field>
            <Field data-invalid={!!passwordError || undefined}>
              <FieldLabel htmlFor="confirmPassword">Подтвердите пароль</FieldLabel>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="••••••••"
                  required
                  minLength={8}
                  aria-invalid={!!passwordError}
                  onChange={() => passwordError && setPasswordError("")}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {passwordError && <p className="text-sm text-foreground">{passwordError}</p>}
            </Field>
            <Button type="submit" className="w-full">
              Сбросить пароль
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
