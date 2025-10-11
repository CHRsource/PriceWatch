import { z } from "zod"

// Кастомная карта ошибок Zod на русском языке
export const russianErrorMap: z.ZodErrorMap = (issue) => {
  if (issue.code === z.ZodIssueCode.invalid_type) {
    if (issue.expected === "number") {
      return { message: "Ожидается число" }
    }
    if (issue.expected === "string") {
      return { message: "Ожидается текст" }
    }
    if (issue.expected === "boolean") {
      return { message: "Ожидается да/нет" }
    }
    return { message: `Ожидается ${issue.expected}, получено ${issue.received}` }
  }

  if (issue.code === z.ZodIssueCode.too_small) {
    if (issue.type === "number") {
      if (issue.minimum === 1) {
        return { message: "Значение должно быть положительным" }
      }
      return { message: `Минимальное значение: ${issue.minimum}` }
    }
    if (issue.type === "string") {
      return { message: `Минимум ${issue.minimum} символов` }
    }
  }

  if (issue.code === z.ZodIssueCode.too_big) {
    if (issue.type === "number") {
      return { message: `Максимальное значение: ${issue.maximum}` }
    }
    if (issue.type === "string") {
      return { message: `Максимум ${issue.maximum} символов` }
    }
  }

  if (issue.code === z.ZodIssueCode.invalid_format) {
    if (issue.format === "email") {
      return { message: "Некорректный email адрес" }
    }
    if (issue.format === "url") {
      return { message: "Некорректный URL адрес" }
    }
  }

  if (issue.code === z.ZodIssueCode.custom) {
    return { message: issue.message || "Некорректное значение" }
  }

  // Дефолтное сообщение - для Zod v4 нужно вернуть null чтобы использовалось дефолтное
  return null
}

// Устанавливаем глобально
z.setErrorMap(russianErrorMap)
