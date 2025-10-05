import { z } from "zod"

/**
 * Environment variables schema with validation
 */
const envSchema = z.object({
  VITE_API_URL: z.string().url().default("/api/v1"),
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
