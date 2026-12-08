/**
 * Choose a new password — /reset-password (A7). Opened from the reset email
 * (Supabase Auth recovery link). On success the user is signed in and taken to
 * their own area.
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { ROUTES } from '@contract/routes'
import { Loading } from '@/components/shared/QueryState'
import { TextField } from '@/components/shared/TextField'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { authErrorMessage } from '@/features/auth/authErrorMessage'
import { homeForRole } from '@/features/auth/roleHome'
import { resetPasswordSchema, type ResetPasswordValues } from '@/features/auth/schemas'
import { usePasswordRecovery, useUpdatePassword } from '@/features/auth/useAuthMutations'
import { PASSWORD_MIN_LENGTH } from '@/lib/constants'

function NewPasswordForm() {
  const navigate = useNavigate()
  const update = useUpdatePassword()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordValues>({ resolver: zodResolver(resetPasswordSchema), defaultValues: { password: '', confirm_password: '' } })

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(({ password }) =>
        update.mutate(password, { onSuccess: (profile) => void navigate(homeForRole(profile.role), { replace: true }) }),
      )}
    >
      <TextField
        id="password"
        label={`New password (at least ${PASSWORD_MIN_LENGTH} characters)`}
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register('password')}
      />
      <TextField
        id="confirm_password"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        error={errors.confirm_password?.message}
        {...register('confirm_password')}
      />
      {update.isError && (
        <Alert variant="destructive" className="border-destructive">
          <AlertDescription className="text-destructive">{authErrorMessage(update.error)}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" disabled={update.isPending} className="w-full">
        {update.isPending ? 'Saving…' : 'Save new password'}
      </Button>
    </form>
  )
}

export default function ResetPasswordPage() {
  const recovery = usePasswordRecovery()

  return (
    <section aria-labelledby="reset-title" className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 id="reset-title" className="text-hero font-semibold">
        Choose a new password
      </h1>
      {recovery.isPending && <Loading label="Checking your reset link…" />}
      {recovery.data === true && <NewPasswordForm />}
      {(recovery.isError || recovery.data === false) && (
        <>
          <Alert variant="destructive" className="border-destructive">
            <AlertDescription className="text-destructive">This reset link has expired or has already been used.</AlertDescription>
          </Alert>
          <Button asChild className="self-start">
            <Link to={ROUTES.forgotPassword}>Send a new link</Link>
          </Button>
        </>
      )}
    </section>
  )
}
