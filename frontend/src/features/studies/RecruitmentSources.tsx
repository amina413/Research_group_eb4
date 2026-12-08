/**
 * Recruitment sources for a study (B3, B4): one QR code + link per source,
 * with download / print, and a form to add a source. Each source has its own
 * code so sign-ups can be traced (R-R1).
 */
import { QRCodeCanvas } from 'qrcode.react'
import { useId, useRef, useState } from 'react'
import type { RecruitmentSourceRow, StudyRow } from '@contract/database.types'
import { CopyField } from '@/components/shared/CopyField'
import { FieldError } from '@/components/shared/FieldError'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { joinUrl } from '@/lib/joinUrl'
import { useCreateRecruitmentSource } from './useStudies'

/** QR size in canvas pixels: large enough to print on a poster. */
const QR_PIXELS = 512

export function SourceCard({ source, study }: { source: RecruitmentSourceRow; study: StudyRow }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const url = joinUrl(source.code)
  const fileName = `qr-${source.code}.png`

  function download() {
    const dataUrl = canvasRef.current?.toDataURL('image/png')
    if (!dataUrl) return
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = fileName
    a.click()
  }

  function print() {
    const dataUrl = canvasRef.current?.toDataURL('image/png')
    const win = dataUrl ? window.open('', '_blank') : null
    if (!win || !dataUrl) return
    const doc = win.document
    doc.title = `${study.title} – ${source.label}`
    const h1 = doc.createElement('h1')
    h1.textContent = study.title
    const img = doc.createElement('img')
    img.src = dataUrl
    img.alt = `QR code for ${study.title}`
    img.style.width = '60mm'
    const p = doc.createElement('p')
    p.textContent = url
    doc.body.style.fontFamily = 'sans-serif'
    doc.body.style.textAlign = 'center'
    doc.body.append(h1, img, p)
    img.onload = () => win.print()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          {source.label}
          {source.is_default && <span className="text-helper font-medium text-muted-foreground">(default)</span>}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* The canvas is drawn large (for printing) and scaled down to the qr token size. */}
        <div className="size-qr shrink-0 overflow-hidden rounded-sm bg-card ring-1 ring-border">
          <QRCodeCanvas
            ref={canvasRef}
            value={url}
            size={QR_PIXELS}
            marginSize={2}
            role="img"
            aria-label={`QR code for ${source.label}: ${url}`}
            style={{ width: '100%', height: '100%' }}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <CopyField label="Study link" value={url} />
          <p className="text-helper text-muted-foreground">
            Join code <span className="font-semibold text-foreground">{source.code}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={download}>
              Download QR
            </Button>
            <Button type="button" variant="secondary" onClick={print}>
              Print
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function AddSourceForm({ studyId }: { studyId: string }) {
  const id = useId()
  const [label, setLabel] = useState('')
  const [error, setError] = useState<string | null>(null)
  const create = useCreateRecruitmentSource(studyId)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = label.trim()
    if (!trimmed) return setError('Enter a name for the source, e.g. "Library poster"')
    if (trimmed.length > 60) return setError('Keep the name under 60 characters')
    setError(null)
    create.mutate(trimmed, { onSuccess: () => setLabel('') })
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-2">
      <Label htmlFor={id}>Add a recruitment source</Label>
      <p id={`${id}-hint`} className="text-helper text-muted-foreground">
        Each source gets its own QR code, so you can see where sign-ups come from.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={id}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g. Instagram"
          className="sm:max-w-80"
          aria-invalid={error ? true : undefined}
          aria-describedby={[`${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')}
        />
        <Button type="submit" variant="secondary" disabled={create.isPending}>
          {create.isPending ? 'Adding…' : 'Add source'}
        </Button>
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      {create.isError && <FieldError>We couldn't add the source. Please try again.</FieldError>}
    </form>
  )
}

export function RecruitmentSources({ study, sources }: { study: StudyRow; sources: RecruitmentSourceRow[] }) {
  return (
    <div className="flex flex-col gap-4">
      {sources.map((s) => (
        <SourceCard key={s.id} source={s} study={study} />
      ))}
      <AddSourceForm studyId={study.id} />
    </div>
  )
}

/** C6 — sign-ups by source as simple horizontal bars (chart-1 on the tint track). */
export function SignUpsBySource({ bySource }: { bySource: { label: string; code: string; count: number }[] }) {
  const max = Math.max(1, ...bySource.map((s) => s.count))
  if (bySource.length === 0) return <p className="text-muted-foreground">No recruitment sources yet.</p>
  return (
    <ul className="flex flex-col gap-3">
      {bySource.map((s) => (
        <li key={s.code} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3">
          <span className="truncate">{s.label}</span>
          <span aria-hidden className="h-3 rounded-full bg-secondary">
            <span className="block h-full rounded-full bg-chart-1" style={{ width: `${(s.count / max) * 100}%` }} />
          </span>
          <span className="font-semibold">
            {s.count} <span className="sr-only">{s.count === 1 ? 'sign-up' : 'sign-ups'}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
