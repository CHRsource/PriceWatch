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
  // Per-feature MSW toggles (default: true)
  VITE_MOCK_AUTH: z
    .string()
    .optional()
    .transform((val) => (val === undefined ? true : val === "true")),
  VITE_MOCK_WATCH_ITEMS: z
    .string()
    .optional()
    .transform((val) => (val === undefined ? true : val === "true")),
  VITE_MOCK_NOTIFICATIONS: z
    .string()
    .optional()
    .transform((val) => (val === undefined ? true : val === "true")),
  VITE_MOCK_SOURCES: z
    .string()
    .optional()
    .transform((val) => (val === undefined ? true : val === "true")),
  VITE_MOCK_USER: z
    .string()
    .optional()
    .transform((val) => (val === undefined ? true : val === "true")),
  VITE_ENABLE_SSE: z
    .string()
    .optional()
    .default("false")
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
    VITE_MOCK_AUTH: import.meta.env.VITE_MOCK_AUTH,
    VITE_MOCK_WATCH_ITEMS: import.meta.env.VITE_MOCK_WATCH_ITEMS,
    VITE_MOCK_NOTIFICATIONS: import.meta.env.VITE_MOCK_NOTIFICATIONS,
    VITE_MOCK_SOURCES: import.meta.env.VITE_MOCK_SOURCES,
    VITE_MOCK_USER: import.meta.env.VITE_MOCK_USER,
    VITE_ENABLE_SSE: import.meta.env.VITE_ENABLE_SSE,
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
