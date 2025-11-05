import { zodResolver } from "@hookform/resolvers/zod"
import { HelpCircle } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { z } from "zod"

import { ROUTES } from "@/app/routes"
import { ModeToggle } from "@/components/mode-toggle"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { usePageTitle } from "@/hooks/use-page-title"
import { authAPI } from "@/lib/api"
import { handleApiError } from "@/lib/error-handler"
import { getBrowserTimezone, RUSSIAN_TIMEZONES } from "@/lib/timezone"
import { cn } from "@/lib/utils"

const signupSchema = z
  .object({
    name: z.string().min(2, "Имя должно содержать минимум 2 символа"),
    email: z.email("Введите корректный email"),
    timezone: z.string().min(1, "Выберите часовой пояс"),
    password: z.string().min(8, "Пароль должен содержать минимум 8 символов"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Пароли не совпадают",
    path: ["confirmPassword"],
  })

type SignupFormData = z.infer<typeof signupSchema>

export function SignupForm({ className, ...props }: React.ComponentProps<"div">) {
  usePageTitle("Регистрация")

  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [emailConflictError, setEmailConflictError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      timezone: getBrowserTimezone(),
    },
  })

  const timezone = watch("timezone")

  const onSubmit = async (data: SignupFormData) => {
    setIsLoading(true)
    setEmailConflictError(null) // Сбрасываем предыдущую ошибку

    try {
      await authAPI.register(data.email, data.password, data.timezone)
      toast.success("Регистрация успешна!", {
        description: "Проверьте email для подтверждения аккаунта",
      })
      // Показываем сообщение о подтверждении email
      setShowConfirmation(true)
    } catch (err: unknown) {
      const error = handleApiError(err, undefined, true)

      // Специальная обработка для 409 - email уже зарегистрирован
      if (error.status === 409) {
        setEmailConflictError(
          "Этот email уже зарегистрирован. Попробуйте войти или используйте другой email."
        )
        // Toast не показываем, достаточно визуальной индикации в поле
      } else {
        // Для других ошибок показываем общее сообщение
        toast.error(error.message || "Ошибка при регистрации", {
          description: error.status ? `Код: ${error.status}` : undefined,
        })
      }
    } finally {
      setIsLoading(false)
    }
  }

  // Если регистрация успешна, показываем экран подтверждения
  if (showConfirmation) {
    return (
      <div className={cn("flex flex-col gap-6 relative", className)} {...props}>
        <div className="fixed bottom-6 right-6 z-50">
          <ModeToggle />
        </div>
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Проверьте email</CardTitle>
            <CardDescription>
              Мы отправили письмо с подтверждением на ваш email. Перейдите по ссылке в письме для
              активации аккаунта.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Button onClick={() => navigate(ROUTES.LOGIN)} className="w-full">
              Перейти на страницу входа
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className={cn("flex flex-col gap-6 relative", className)} {...props}>
      <div className="fixed bottom-6 right-6 z-50">
        <ModeToggle />
      </div>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Создайте аккаунт</CardTitle>
          <CardDescription>Введите email для создания аккаунта</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)}>
            <FieldGroup className="gap-5">
              <Field>
                <FieldLabel htmlFor="name">Полное имя</FieldLabel>
                <Input
                  id="name"
                  type="text"
                  placeholder="Иван Иванов"
                  {...register("name")}
                  aria-invalid={!!errors.name}
                />
                {errors.name && <FieldError>{errors.name.message}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="email">Электронная почта</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  {...register("email", {
                    onChange: () => setEmailConflictError(null), // Сбрасываем ошибку при изменении
                  })}
                  aria-invalid={!!(errors.email || emailConflictError)}
                />
                {errors.email && <FieldError>{errors.email.message}</FieldError>}
                {emailConflictError && <FieldError>{emailConflictError}</FieldError>}
              </Field>

              <Field>
                <div className="flex items-center gap-1.5">
                  <FieldLabel htmlFor="timezone">Часовой пояс</FieldLabel>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="inline-flex">
                        <HelpCircle className="h-4 w-4 text-muted-foreground" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Используется для отправки уведомлений в удобное для вас время</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Select value={timezone} onValueChange={(value) => setValue("timezone", value)}>
                  <SelectTrigger id="timezone" className="w-full">
                    <SelectValue placeholder="Выберите часовой пояс" />
                  </SelectTrigger>
                  <SelectContent>
                    {RUSSIAN_TIMEZONES.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.timezone && <FieldError>{errors.timezone.message}</FieldError>}
              </Field>

              <Field className="gap-2">
                <Field className="grid grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel htmlFor="password">Пароль</FieldLabel>
                    <Input
                      id="password"
                      type="password"
                      {...register("password")}
                      aria-invalid={!!errors.password}
                    />
                    {errors.password && <FieldError>{errors.password.message}</FieldError>}
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="confirm-password">Подтвердите пароль</FieldLabel>
                    <Input
                      id="confirm-password"
                      type="password"
                      {...register("confirmPassword")}
                      aria-invalid={!!errors.confirmPassword}
                    />
                    {errors.confirmPassword && (
                      <FieldError>{errors.confirmPassword.message}</FieldError>
                    )}
                  </Field>
                </Field>
                <FieldDescription>Минимум 8 символов.</FieldDescription>
              </Field>

              <Field>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Создание аккаунта..." : "Создать аккаунт"}
                </Button>
                <FieldDescription className="text-center">
                  Уже есть аккаунт?{" "}
                  <Link
                    to={ROUTES.LOGIN}
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Войти
                  </Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
      <FieldDescription className="px-6 text-center">
        Продолжая, вы соглашаетесь с <a href="#">Условиями использования</a> и{" "}
        <a href="#">Политикой конфиденциальности</a>.
      </FieldDescription>
    </div>
  )
}
