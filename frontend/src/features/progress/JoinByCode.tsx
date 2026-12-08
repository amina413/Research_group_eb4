/** "Join by code" box: opens the study landing page for a recruitment code (C1). */
import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@contract/routes'
import { FieldError } from '@/components/shared/FieldError'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const CODE = /^[A-Za-z0-9]{8}$/

export function JoinByCode() {
  const id = useId()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = code.trim()
    if (!CODE.test(trimmed)) {
      setError('Enter the 8-character code from the study poster or link')
      return
    }
    void navigate(ROUTES.join(trimmed.toUpperCase()))
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-2">
      <Label htmlFor={id}>Join a study by code</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={id}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          className="sm:max-w-60"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <Button type="submit">Find study</Button>
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </form>
  )
}
