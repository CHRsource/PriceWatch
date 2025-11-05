import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { RUSSIAN_TIMEZONES } from "@/lib/timezone"

// Zod validation schema
const profileFormSchema = z.object({
  name: z.string().max(100, "Имя не может превышать 100 символов").optional().or(z.literal("")),
  timezone: z.string().min(1, "Выберите часовой пояс"),
})

export type ProfileFormData = z.infer<typeof profileFormSchema>

export interface ProfileFormProps {
  defaultValues: {
    email: string
    name?: string
    timezone: string
    user_id: string
  }
  onSubmit: (data: ProfileFormData) => Promise<void>
  isLoading?: boolean
}

export function ProfileForm({ defaultValues, onSubmit, isLoading = false }: ProfileFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    setValue,
    watch,
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: defaultValues.name || "",
      timezone: defaultValues.timezone,
    },
  })

  const selectedTimezone = watch("timezone")

  // Update form when defaultValues change
  useEffect(() => {
    setValue("name", defaultValues.name || "")
    setValue("timezone", defaultValues.timezone)
  }, [defaultValues, setValue])

  const handleFormSubmit = async (data: ProfileFormData) => {
    await onSubmit(data)
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)}>
      <FieldGroup className="gap-5">
        {/* Email field (read-only) */}
        <Field className="gap-2">
          <FieldLabel htmlFor="email">Электронная почта</FieldLabel>
          <Input id="email" type="email" value={defaultValues.email} disabled />
          <FieldDescription>Ваш адрес электронной почты</FieldDescription>
        </Field>

        {/* User ID field (read-only) */}
        <Field className="gap-2">
          <FieldLabel htmlFor="user_id">ID пользователя</FieldLabel>
          <Input id="user_id" type="text" value={defaultValues.user_id} disabled />
          <FieldDescription>Уникальный идентификатор вашего аккаунта</FieldDescription>
        </Field>

        {/* Name field (editable) */}
        <Field data-invalid={!!errors.name} className="gap-2">
          <FieldLabel htmlFor="name">Имя</FieldLabel>
          <Input
            id="name"
            type="text"
            placeholder="Введите ваше имя"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
          <FieldDescription>Ваше имя (необязательно, максимум 100 символов)</FieldDescription>
          {errors.name && <FieldError>{errors.name.message}</FieldError>}
        </Field>

        {/* Timezone select (editable) */}
        <Field data-invalid={!!errors.timezone} className="gap-2">
          <FieldLabel htmlFor="timezone">Часовой пояс</FieldLabel>
          <Select
            value={selectedTimezone}
            onValueChange={(value) => setValue("timezone", value, { shouldDirty: true })}
          >
            <SelectTrigger id="timezone" aria-invalid={!!errors.timezone} className="w-full">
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
          <FieldDescription>Ваш часовой пояс для отображения времени</FieldDescription>
          {errors.timezone && <FieldError>{errors.timezone.message}</FieldError>}
        </Field>

        {/* Save button */}
        <Field>
          <Button type="submit" disabled={!isDirty || isLoading} className="w-full">
            {isLoading ? "Сохранение..." : "Сохранить изменения"}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}
