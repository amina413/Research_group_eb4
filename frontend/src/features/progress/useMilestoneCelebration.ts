/**
 * D6 — celebrate milestone rewards the participant hasn't seen yet: returns
 * them once and fires confetti (skipped for reduced motion). "Seen" is kept
 * per enrolment in localStorage; unlocking itself is the backend's job (R-M8).
 */
import confetti from 'canvas-confetti'
import { useEffect, useMemo } from 'react'
import type { ParticipationSummary } from '@contract/database.types'

type Milestone = ParticipationSummary['unlocked_milestones'][number]

const key = (enrolmentId: string) => `kv6014.seenMilestones.${enrolmentId}`

function loadSeen(enrolmentId: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key(enrolmentId)) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function saveSeen(enrolmentId: string, ids: string[]): void {
  try {
    localStorage.setItem(key(enrolmentId), JSON.stringify(ids))
  } catch {
    // Storage blocked — we may celebrate again next time.
  }
}

function celebrate(): void {
  // No canvas in some environments (e.g. tests); skip quietly there.
  if (typeof window.matchMedia !== 'function') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  void confetti({ particleCount: 120, spread: 70, origin: { y: 0.3 }, disableForReducedMotion: true })
}

export function useMilestoneCelebration(summary: ParticipationSummary | undefined): Milestone[] {
  const enrolmentId = summary?.enrolment_id
  // What had been seen when this enrolment was first shown, so the alert stays
  // up for this visit even after the ids are saved as seen.
  const seenBefore = useMemo(() => new Set(enrolmentId ? loadSeen(enrolmentId) : []), [enrolmentId])
  const fresh = summary ? summary.unlocked_milestones.filter((m) => !seenBefore.has(m.reward_id)) : []

  const freshKey = fresh.map((m) => m.reward_id).join(',')
  useEffect(() => {
    if (!enrolmentId || freshKey === '') return
    const stored = new Set(loadSeen(enrolmentId))
    const ids = freshKey.split(',')
    if (ids.every((id) => stored.has(id))) return
    saveSeen(enrolmentId, [...new Set([...stored, ...ids])])
    celebrate()
  }, [enrolmentId, freshKey])

  return fresh
}
