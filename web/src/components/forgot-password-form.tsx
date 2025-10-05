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
import { Input } from "@/components/ui/input"

export function ForgotPasswordForm({
  onSubmit,
  ...props
}: Omit<React.ComponentProps<typeof Card>, 'onSubmit'> & {
  onSubmit?: (email: string) => void | Promise<void>
}) {
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const email = formData.get("email") as string
    await onSubmit?.(email)
  }

  return (
    <Card {...props}>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">Восстановление пароля</CardTitle>
        <CardDescription>
          Введите адрес электронной почты, привязанный к вашему аккаунту
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="example@mail.com"
                required
              />
              <FieldDescription>
                Мы отправим код подтверждения на эту почту
              </FieldDescription>
            </Field>
            <Button type="submit" className="w-full">
              Отправить код
            </Button>
            <FieldDescription className="text-center">
              Вспомнили пароль?{" "}
              <a href="/login" className="underline">
                Войти
              </a>
            </FieldDescription>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
