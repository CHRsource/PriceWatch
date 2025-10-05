import { z } from "zod"

/**
 * Environment variables schema with validation
 */
const envSchema = z.object({
  VITE_API_URL: z
    .string()
    .default("/api/v1")
    .refine(
      (val) => {
        // Allow relative paths starting with /
        if (val.startsWith("/")) return true
        // Allow full URLs
        try {
          new URL(val)
          return true
        } catch {
          return false
        }
      },
      { message: "Must be a valid URL or relative path starting with /" }
    ),
  VITE_ENABLE_MOCKS: z
    .string()
    .optional()
    .transform((val) => val === "true"),
})

/**
 * Parse and validate environment variables
 * Throws an error if validation fails
 */
function parseEnv() {
  const result = envSchema.safeParse({
    VITE_API_URL: import.meta.env.VITE_API_URL,
    VITE_ENABLE_MOCKS: import.meta.env.VITE_ENABLE_MOCKS,
  })

  if (!result.success) {
    console.error("❌ Invalid environment variables:", result.error.format())
    throw new Error("Invalid environment variables")
  }

  return result.data
}

/**
 * Validated environment configuration
 */
export const config = parseEnv()
