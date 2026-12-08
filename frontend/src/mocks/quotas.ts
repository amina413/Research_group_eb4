// Mock data MUST use exact contract field names and enum values.
import type { StudyQuotaRow } from '@contract/database.types';
import { mockTable } from '@/mocks/store';

const MOOD = '11111111-1111-1111-1111-111111111111';
const MOOD_AGE_BAND = 'c1000000-0000-0000-0000-000000000001';

/** Age-band quotas on the Daily Mood & Sleep Study (R-R9). Targets add up to the study target (50). */
export const mockStudyQuotas: StudyQuotaRow[] = [
  { id: 'd1000000-0000-4000-8000-000000000001', study_id: MOOD, question_id: MOOD_AGE_BAND, choice_value: '18_24', target_count: 15, created_at: '2026-10-21T09:00:00Z' },
  { id: 'd1000000-0000-4000-8000-000000000002', study_id: MOOD, question_id: MOOD_AGE_BAND, choice_value: '25_34', target_count: 15, created_at: '2026-10-21T09:00:00Z' },
  { id: 'd1000000-0000-4000-8000-000000000003', study_id: MOOD, question_id: MOOD_AGE_BAND, choice_value: '35_44', target_count: 10, created_at: '2026-10-21T09:00:00Z' },
  { id: 'd1000000-0000-4000-8000-000000000004', study_id: MOOD, question_id: MOOD_AGE_BAND, choice_value: '45_54', target_count: 5, created_at: '2026-10-21T09:00:00Z' },
  { id: 'd1000000-0000-4000-8000-000000000005', study_id: MOOD, question_id: MOOD_AGE_BAND, choice_value: '55_plus', target_count: 5, created_at: '2026-10-21T09:00:00Z' },
];

export const studyQuotasTable = mockTable<StudyQuotaRow>('kv6014.mockStudyQuotas', () => structuredClone(mockStudyQuotas));
