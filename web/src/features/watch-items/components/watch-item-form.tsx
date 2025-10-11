import { zodResolver } from "@hookform/resolvers/zod"
import { IconHelp, IconInfoCircle } from "@tabler/icons-react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

// Схема для валидации формы
const watchItemFormSchema = z
  .object({
    url: z.string().url("Введите корректный URL"),
    type: z.enum(["price", "availability"], {
      message: "Выберите тип отслеживания",
    }),
    thresholdMode: z.enum(["below", "change_pct", "in_stock"]),
    thresholdValue: z.number().min(0, "Цена не может быть отрицательной").optional(),
    thresholdPercent: z.number().min(1, "Минимум 1%").max(100, "Максимум 100%").optional(),
    thresholdAbsolute: z.number().min(1, "Минимум 1 рубль").optional(),
    checkIntervalMin: z
      .number()
      .min(30, "Минимум 30 минут")
      .max(1440, "Максимум 1440 минут (24 часа)"),
    saveSnapshots: z.boolean(),
  })
  .refine(
    (data) => {
      if (data.thresholdMode === "below" && !data.thresholdValue) return false
      if (data.thresholdMode === "change_pct" && !data.thresholdPercent) return false
      return true
    },
    {
      message: "Заполните пороговое значение",
      path: ["thresholdValue"],
    }
  )

export type WatchItemFormData = z.infer<typeof watchItemFormSchema>

interface WatchItemFormProps {
  defaultValues?: Partial<WatchItemFormData>
  onSubmit: (data: WatchItemFormData) => void
  isLoading?: boolean
}

export function WatchItemForm({ defaultValues, onSubmit, isLoading }: WatchItemFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<WatchItemFormData>({
    resolver: zodResolver(watchItemFormSchema),
    defaultValues: {
      type: "price",
      thresholdMode: "below",
      checkIntervalMin: 180,
      saveSnapshots: true,
      ...defaultValues,
    },
  })

  const type = watch("type")
  const thresholdMode = watch("thresholdMode")

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <FieldGroup className="gap-4">
        {/* URL */}
        <Field>
          <FieldLabel htmlFor="url">URL товара *</FieldLabel>
          <Input
            id="url"
            type="url"
            placeholder="https://www.ozon.ru/product/..."
            {...register("url")}
          />
          {errors.url && <FieldError>{errors.url.message}</FieldError>}
          <FieldDescription>Поддерживаемые домены: ozon.ru, wildberries.ru</FieldDescription>
        </Field>

        {/* Тип отслеживания и Условие срабатывания в одной строке */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="type">Тип отслеживания *</FieldLabel>
            <select
              id="type"
              {...register("type")}
              onChange={(e) => {
                setValue("type", e.target.value as "price" | "availability")
                // Сброс режима порога при смене типа
                if (e.target.value === "availability") {
                  setValue("thresholdMode", "in_stock")
                } else {
                  setValue("thresholdMode", "below")
                }
              }}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="price">Цена</option>
              <option value="availability">Наличие</option>
            </select>
            {errors.type && <FieldError>{errors.type.message}</FieldError>}
          </Field>

          {/* Условие срабатывания */}
          {type === "price" && (
            <Field>
              <FieldLabel htmlFor="thresholdMode">Условие срабатывания *</FieldLabel>
              <select
                id="thresholdMode"
                {...register("thresholdMode")}
                onChange={(e) =>
                  setValue("thresholdMode", e.target.value as "below" | "change_pct")
                }
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="below">Цена ниже порога</option>
                <option value="change_pct">Изменение цены на %</option>
              </select>
            </Field>
          )}
        </div>

        {type === "price" && (
          <>
            {thresholdMode === "below" && (
              <Field>
                <div className="flex items-center gap-2">
                  <FieldLabel htmlFor="thresholdValue">Пороговая цена (₽) *</FieldLabel>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <IconHelp className="size-4" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Вы получите уведомление, когда цена товара станет <strong>ниже</strong>{" "}
                          указанного значения.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <Input
                  id="thresholdValue"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="27990"
                  {...register("thresholdValue", { valueAsNumber: true })}
                />
                {errors.thresholdValue && <FieldError>{errors.thresholdValue.message}</FieldError>}
              </Field>
            )}

            {thresholdMode === "change_pct" && (
              <Field>
                <FieldLabel htmlFor="thresholdPercent">Процент изменения (%) *</FieldLabel>
                <Input
                  id="thresholdPercent"
                  type="number"
                  min="1"
                  max="100"
                  placeholder="10"
                  {...register("thresholdPercent", { valueAsNumber: true })}
                />
                {errors.thresholdPercent && (
                  <FieldError>{errors.thresholdPercent.message}</FieldError>
                )}
                <FieldDescription>От 1% до 100%</FieldDescription>
              </Field>
            )}
          </>
        )}

        {type === "availability" && (
          <div className="rounded-md border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950">
            <div className="flex gap-2">
              <IconInfoCircle className="size-5 text-blue-600 dark:text-blue-400" />
              <div className="text-sm text-blue-900 dark:text-blue-100">
                Уведомление придёт, когда товар появится в наличии
              </div>
            </div>
          </div>
        )}

        {/* Интервал проверки */}
        <Field>
          <FieldLabel htmlFor="checkIntervalMin">Интервал проверки (минуты) *</FieldLabel>
          <Input
            id="checkIntervalMin"
            type="number"
            min="30"
            max="1440"
            placeholder="180"
            {...register("checkIntervalMin", { valueAsNumber: true })}
          />
          {errors.checkIntervalMin && <FieldError>{errors.checkIntervalMin.message}</FieldError>}
          <FieldDescription>Минимум 30 минут, максимум 24 часа</FieldDescription>
        </Field>

        {/* Сохранение снимков */}
        <Field>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="saveSnapshots"
              className="size-4 rounded border-gray-300"
              {...register("saveSnapshots")}
            />
            <FieldLabel htmlFor="saveSnapshots" className="mb-0">
              Сохранять HTML-снимки страницы
            </FieldLabel>
          </div>
          <FieldDescription>Полезно для анализа и отладки</FieldDescription>
        </Field>
      </FieldGroup>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Сохранение..." : "Сохранить"}
        </Button>
      </div>
    </form>
  )
}
