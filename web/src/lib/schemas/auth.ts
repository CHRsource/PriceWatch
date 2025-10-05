import { z } from "zod"

/**
 * Auth API response schemas
 */

export const authTokensSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
})

export const loginResponseSchema = authTokensSchema.extend({
  user: z
    .object({
      id: z.string(),
      email: z.string().email(),
      created_at: z.string(),
    })
    .optional(),
})

export const registerResponseSchema = authTokensSchema.extend({
  user: z
    .object({
      id: z.string(),
      email: z.string().email(),
      timezone: z.string(),
      created_at: z.string(),
    })
    .optional(),
})

export const verifyCodeResponseSchema = z.object({
  valid: z.boolean(),
  message: z.string().optional(),
})

export type AuthTokens = z.infer<typeof authTokensSchema>
export type LoginResponse = z.infer<typeof loginResponseSchema>
export type RegisterResponse = z.infer<typeof registerResponseSchema>
export type VerifyCodeResponse = z.infer<typeof verifyCodeResponseSchema>
