/**
 * Forgot password — /forgot-password (A7). Linked from "Forgot your password?"
 * on the log-in page (Figma 69-1309). The confirmation is the same whether or
 * not the email has an account, so the page can't be used to find accounts.
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { ROUTES } from '@contract/routes'
import { TextField } from '@/components/shared/TextField'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { forgotPasswordSchema, type ForgotPasswordValues } from '@/features/auth/schemas'
import { useRequestPasswordReset } from '@/features/auth/useAuthMutations'

const linkClass = 'font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground'

export default function ForgotPasswordPage() {
  const reset = useRequestPasswordReset()
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } })

  return (
    <section aria-labelledby="forgot-title" className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 id="forgot-title" className="text-hero font-semibold">
        Reset your password
      </h1>

      {reset.isSuccess ? (
        <>
          <Alert variant="success" role="status">
            <AlertTitle>Check your email</AlertTitle>
            <AlertDescription>
              If there's an account for {getValues('email').trim()}, we've sent a link to choose a new password. The link works once.
            </AlertDescription>
          </Alert>
          {import.meta.env.VITE_USE_MOCKS !== 'false' && (
            <p className="text-muted-foreground">
              Demo mode doesn't send emails.{' '}
              <Link to={ROUTES.resetPassword} className={linkClass}>
                Open the reset link
              </Link>
            </p>
          )}
          <Link to={ROUTES.login} className={linkClass}>
            Back to log in
          </Link>
        </>
      ) : (
        <>
          <p>Enter the email you signed up with and we'll send you a link to choose a new password.</p>
          <form noValidate onSubmit={handleSubmit(({ email }) => reset.mutate(email.trim()))} className="flex flex-col gap-4">
            <TextField id="email" label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
            {reset.isError && (
              <Alert variant="destructive" className="border-destructive">
                <AlertDescription className="text-destructive">Something went wrong. Please try again.</AlertDescription>
              </Alert>
            )}
            <Button type="submit" disabled={reset.isPending} className="w-full">
              {reset.isPending ? 'Sending…' : 'Send reset link'}
            </Button>
          </form>
          <p className="text-center">
            <Link to={ROUTES.login} className={linkClass}>
              Back to log in
            </Link>
          </p>
        </>
      )}
    </section>
  )
}
