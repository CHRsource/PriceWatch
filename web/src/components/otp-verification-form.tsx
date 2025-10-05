import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"

const RESEND_TIMEOUT = 60 // секунды

export function OTPVerificationForm({
  email,
  onSubmit,
  onResend,
  resendTimeout = RESEND_TIMEOUT,
  ...props
}: Omit<React.ComponentProps<typeof Card>, 'onSubmit'> & {
  email?: string
  onSubmit?: (code: string) => void | Promise<void>
  onResend?: () => void | Promise<void>
  resendTimeout?: number
}) {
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
    const code = formData.get("otp") as string
    await onSubmit?.(code)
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
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <Card {...props}>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">Введите код подтверждения</CardTitle>
        <CardDescription>
          Мы отправили 6-значный код на {email || "вашу почту"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="otp" className="sr-only">
                Код подтверждения
              </FieldLabel>
              <InputOTP maxLength={6} id="otp" name="otp" required>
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
                Введите 6-значный код, отправленный на вашу почту
              </FieldDescription>
            </Field>
            <Button type="submit" className="w-full">
              Подтвердить
            </Button>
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
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
