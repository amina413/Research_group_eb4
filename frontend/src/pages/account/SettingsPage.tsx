/**
 * Account settings — /settings (A4 edit profile, D8 reminder emails for
 * participants, A5 delete my account and data). Any signed-in role.
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import type { ProfileRow } from '@contract/database.types'
import { ROUTES } from '@contract/routes'
import { ErrorSummary } from '@/components/shared/ErrorSummary'
import { Loading } from '@/components/shared/QueryState'
import { TextField } from '@/components/shared/TextField'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { useDeleteMyAccount, useUpdateMyProfile } from '@/features/account/useAccount'
import { useCurrentProfile } from '@/features/auth/useCurrentProfile'

const today = () => new Date().toISOString().slice(0, 10)

const profileSchema = z.object({
  full_name: z.string().trim().min(1, 'Enter your full name').max(100, 'Use 100 characters or fewer'),
  date_of_birth: z
    .string()
    .refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Enter a real date')
    .refine((v) => v === '' || v < today(), 'Date of birth must be in the past'),
})
type ProfileFormValues = z.infer<typeof profileSchema>

function ProfileForm({ profile }: { profile: ProfileRow }) {
  const update = useUpdateMyProfile()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitted },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: profile.full_name, date_of_birth: profile.date_of_birth ?? '' },
  })
  const messages = [errors.full_name?.message, errors.date_of_birth?.message].filter((m): m is string => Boolean(m))

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((v) => update.mutate({ full_name: v.full_name.trim(), date_of_birth: v.date_of_birth || null }))}
    >
      {isSubmitted && <ErrorSummary errors={messages} />}
      {update.isSuccess && (
        <Alert variant="success">
          <AlertDescription>Your details have been saved.</AlertDescription>
        </Alert>
      )}
      {update.isError && (
        <Alert variant="destructive">
          <AlertDescription>We couldn't save your details. Please try again.</AlertDescription>
        </Alert>
      )}
      <TextField id="settings-name" label="Full name" autoComplete="name" error={errors.full_name?.message} {...register('full_name')} />
      <TextField id="settings-email" label="Email" value={profile.email} readOnly disabled />
      <TextField id="settings-dob" label="Date of birth (optional)" type="date" autoComplete="bday" error={errors.date_of_birth?.message} {...register('date_of_birth')} />
      <Button type="submit" className="self-start" disabled={update.isPending}>
        {update.isPending ? 'Saving…' : 'Save changes'}
      </Button>
    </form>
  )
}

/** D8, R-M10: saves as soon as it's ticked or unticked. In-app notifications always stay on. */
function ReminderSettings({ profile }: { profile: ProfileRow }) {
  const update = useUpdateMyProfile()
  const on = update.isPending && update.variables?.email_reminders !== undefined ? update.variables.email_reminders : profile.email_reminders

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <Checkbox
          id="email-reminders"
          checked={on}
          disabled={update.isPending}
          aria-describedby="email-reminders-hint"
          onCheckedChange={(v) => update.mutate({ email_reminders: v === true })}
        />
        <div className="flex flex-col gap-1">
          <Label htmlFor="email-reminders">Email me reminders</Label>
          <p id="email-reminders-hint" className="text-muted-foreground">
            When a task is due, or if you've missed tasks in the last few days. You'll still see these on your dashboard.
          </p>
        </div>
      </div>
      <p role="status" className="text-helper font-medium">
        {update.isSuccess && (profile.email_reminders ? 'Reminder emails are on.' : 'Reminder emails are off.')}
      </p>
      {update.isError && (
        <Alert variant="destructive">
          <AlertDescription>We couldn't save your reminder setting. Please try again.</AlertDescription>
        </Alert>
      )}
    </div>
  )
}

function DeleteAccount() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const remove = useDeleteMyAccount(() => void navigate(ROUTES.home, { replace: true }))

  return (
    <>
      <p>This permanently deletes your account, your study enrolments and your answers. You can't undo it.</p>
      <Button variant="destructive" className="self-start" onClick={() => setOpen(true)}>
        Delete my account
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (!o) remove.reset()
          setOpen(o)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>Your account and all your data will be deleted and you'll be signed out. This can't be undone.</DialogDescription>
          </DialogHeader>
          {remove.isError && (
            <Alert variant="destructive">
              <AlertDescription>We couldn't delete your account. Please try again.</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Keep my account
            </Button>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate()}>
              {remove.isPending ? 'Deleting…' : 'Delete account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default function SettingsPage() {
  const { data: profile, isPending } = useCurrentProfile()

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-hero font-semibold">Account settings</h1>
      {isPending && <Loading label="Loading your account…" />}
      {profile && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>
                <h2 className="text-section">Your details</h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ProfileForm profile={profile} />
            </CardContent>
          </Card>
          {profile.role === 'participant' && (
            <Card>
              <CardHeader>
                <CardTitle>
                  <h2 className="text-section">Reminders</h2>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ReminderSettings profile={profile} />
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <CardTitle>
                <h2 className="text-section">Delete account</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <DeleteAccount />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
