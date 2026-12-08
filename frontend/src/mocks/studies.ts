// Mock data MUST use exact contract field names and enum values.
import type { StudyRow } from '@contract/database.types';
import { mockTable } from '@/mocks/store';

/** The researcher who owns every seeded study (= mockProfiles.researcher.id). */
export const MOCK_RESEARCHER_ID = '99999999-9999-9999-9999-999999999999';

export const mockStudies: StudyRow[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    researcher_id: '99999999-9999-9999-9999-999999999999',
    title: 'Daily Mood & Sleep Study',
    description: 'A 12-week study on how sleep affects day-to-day emotions.',
    eligibility_criteria: 'Aged 18+, owns a smartphone.',
    target_participants: 50,
    approved_count: 18,
    payment_threshold_percent: 20,
    contact_name: 'Dr Rae Researcher, School of Psychology',
    contact_email: 'mood.study@example.ac.uk',
    recruitment_closed_at: null,
    status: 'recruiting',
    start_date: '2026-11-02',
    end_date: '2027-01-24',
    created_at: '2026-11-15T10:00:00Z',
    updated_at: '2026-11-15T10:00:00Z',
  },
  {
    // Target reached → full (rule R-R2)
    id: '44444444-4444-4444-4444-444444444444',
    researcher_id: '99999999-9999-9999-9999-999999999999',
    title: 'Step Count & Focus Study',
    description: 'Does walking more during the day help you concentrate?',
    eligibility_criteria: 'Aged 18–30, wears a fitness tracker.',
    target_participants: 8,
    approved_count: 8,
    payment_threshold_percent: 10,
    contact_name: 'Dr Rae Researcher, Sport and Exercise',
    contact_email: 'steps.study@example.ac.uk',
    recruitment_closed_at: '2026-11-10T09:00:00Z',
    status: 'full',
    start_date: '2026-11-16',
    end_date: '2027-01-31',
    created_at: '2026-11-02T10:00:00Z',
    updated_at: '2026-11-17T16:30:00Z',
  },
  {
    id: '55555555-5555-5555-5555-555555555555',
    researcher_id: '99999999-9999-9999-9999-999999999999',
    title: 'Morning Routine Pilot',
    description: 'A short pilot on morning habits and energy levels.',
    eligibility_criteria: 'Aged 18+.',
    target_participants: 6,
    approved_count: 6,
    payment_threshold_percent: 0,
    contact_name: 'Dr Rae Researcher',
    contact_email: null,
    recruitment_closed_at: '2026-08-28T09:00:00Z',
    status: 'completed',
    start_date: '2026-09-01',
    end_date: '2026-10-31',
    created_at: '2026-08-20T10:00:00Z',
    updated_at: '2026-10-31T18:00:00Z',
  },
  {
    id: '66666666-6666-6666-6666-666666666666',
    researcher_id: '99999999-9999-9999-9999-999999999999',
    title: 'Hydration Diary (draft)',
    description: null,
    eligibility_criteria: null,
    target_participants: 30,
    approved_count: 0,
    payment_threshold_percent: 0,
    contact_name: null,
    contact_email: null,
    recruitment_closed_at: null,
    status: 'draft',
    start_date: null,
    end_date: null,
    created_at: '2026-11-16T10:00:00Z',
    updated_at: '2026-11-16T10:00:00Z',
  },
];

/** Editable studies table (researcher B1/B2, admin E1). */
export const studiesTable = mockTable<StudyRow>('kv6014.mockStudies', () => structuredClone(mockStudies));
