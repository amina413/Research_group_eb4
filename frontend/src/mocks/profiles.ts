// Mock data MUST use exact contract field names and enum values.
import type { ProfileRow, UserRole } from '@contract/database.types';

/** One mock signed-in user per role. */
export const mockProfiles: Record<UserRole, ProfileRow> = {
  participant: {
    id: '22222222-2222-2222-2222-222222222222',
    role: 'participant',
    full_name: 'Pat Participant',
    email: 'participant@example.com',
    date_of_birth: '2001-04-12',
    email_reminders: true,
    created_at: '2026-11-01T09:00:00Z',
    updated_at: '2026-11-01T09:00:00Z',
  },
  researcher: {
    // Same id as researcher_id in mocks/studies.ts, so "my studies" lines up.
    id: '99999999-9999-9999-9999-999999999999',
    role: 'researcher',
    full_name: 'Rae Researcher',
    email: 'researcher@example.com',
    date_of_birth: null,
    email_reminders: true,
    created_at: '2026-10-20T09:00:00Z',
    updated_at: '2026-10-20T09:00:00Z',
  },
  admin: {
    id: '33333333-3333-3333-3333-333333333333',
    role: 'admin',
    full_name: 'Ada Admin',
    email: 'admin@example.com',
    date_of_birth: null,
    email_reminders: true,
    created_at: '2026-10-01T09:00:00Z',
    updated_at: '2026-10-01T09:00:00Z',
  },
};

const FIRST_NAMES = ['Amara', 'Ben', 'Chloe', 'Dev', 'Ella', 'Finn', 'Grace', 'Hamza', 'Isla', 'Jack', 'Kiran', 'Leah', 'Mo', 'Nia', 'Owen', 'Priya', 'Quinn', 'Rosa', 'Sam', 'Tara']
const LAST_NAMES = ['Ahmed', 'Brown', 'Clarke', 'Davies', 'Evans', 'Fraser', 'Green', 'Hughes', 'Iqbal', 'Jones', 'Khan', 'Lewis']

/** Id of the n-th generated participant (1-based). */
export const generatedParticipantId = (n: number) => `20000000-0000-4000-8000-${String(n).padStart(12, '0')}`

/** How many generated participants exist (enough for every seeded enrolment). */
export const GENERATED_PARTICIPANT_COUNT = 40

/** Extra participants so researcher and admin tables have realistic data. */
export const generatedParticipants: ProfileRow[] = Array.from({ length: GENERATED_PARTICIPANT_COUNT }, (_, i) => {
  const n = i + 1
  const first = FIRST_NAMES[i % FIRST_NAMES.length]
  const last = LAST_NAMES[(i * 7) % LAST_NAMES.length]
  return {
    id: generatedParticipantId(n),
    role: 'participant',
    full_name: `${first} ${last}`,
    email: `${first}.${last}.${n}@example.com`.toLowerCase(),
    date_of_birth: null,
    email_reminders: true,
    created_at: '2026-11-03T09:00:00Z',
    updated_at: '2026-11-03T09:00:00Z',
  }
})
