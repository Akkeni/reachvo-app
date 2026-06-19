import { z } from 'zod'

export const RegisterSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters long.').max(100)
})

export const VerifyOtpSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
  token: z.string().length(6, 'Verification code must be exactly 6 digits.'),
  type: z.enum(['signup', 'magiclink', 'recovery']).default('signup')
})

export const LoginSchema = z.object({
  email: z.string().email('Please enter a valid email address.')
})

export const OAuthProviderSchema = z.object({
  provider: z.enum(['google', 'linkedin'])
})

export type RegisterInput = z.infer<typeof RegisterSchema>
export type VerifyOtpInput = z.infer<typeof VerifyOtpSchema>
export type LoginInput = z.infer<typeof LoginSchema>
