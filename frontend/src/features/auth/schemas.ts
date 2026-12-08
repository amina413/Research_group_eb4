import { z } from 'zod'
import { PASSWORD_MIN_LENGTH } from '@/lib/constants'

const email = z
  .string()
  .trim()
  .min(1, 'Enter your email address')
  .pipe(z.email('Enter a valid email address, like name@example.com'))

const newPassword = z
  .string()
  .min(1, 'Enter a password')
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)

/** A1 — full_name and email match `profiles`. */
export const registerSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(1, 'Enter your full name')
      .max(100, 'Full name must be 100 characters or fewer'),
    email,
    password: newPassword,
    confirm_password: z.string().min(1, 'Confirm your password'),
  })
  .refine((v) => v.password === v.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  })

export type RegisterValues = z.input<typeof registerSchema>

/** A2 */
export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
})

export type LoginValues = z.input<typeof loginSchema>

/** A7 — ask for a reset email. */
export const forgotPasswordSchema = z.object({ email })

export type ForgotPasswordValues = z.input<typeof forgotPasswordSchema>

/** A7 — choose a new password from the reset link. */
export const resetPasswordSchema = z
  .object({ password: newPassword, confirm_password: z.string().min(1, 'Confirm your password') })
  .refine((v) => v.password === v.confirm_password, { message: 'Passwords do not match', path: ['confirm_password'] })

export type ResetPasswordValues = z.input<typeof resetPasswordSchema>
