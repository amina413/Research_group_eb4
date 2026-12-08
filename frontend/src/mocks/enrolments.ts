/**
 * Mock enrolments + task responses (VITE_USE_MOCKS=true only), kept in
 * localStorage so they survive a reload. Mock data MUST use exact contract
 * field names and enum values.
 *
 * Seeded so the researcher and admin pages have applicants to review and
 * participants with progress. Generated participants come from mocks/profiles.
 */
import type { EnrolmentRow, EnrolmentStatus, Json, TaskResponseRow } from '@contract/database.types';
import { addDays, today } from '@/mocks/dates';
import { generatedParticipantId } from '@/mocks/profiles';
import { mockRecruitmentSources } from '@/mocks/recruitmentSources';
import { occurrencesFor, sampleAnswers, seededRandom } from '@/mocks/schedule';
import { mockTable } from '@/mocks/store';
import { mockStudies, MOCK_RESEARCHER_ID } from '@/mocks/studies';
import { mockTaskQuestions, mockTasks } from '@/mocks/tasks';

const MOOD = '11111111-1111-1111-1111-111111111111';
const STEPS = '44444444-4444-4444-4444-444444444444';
const MORNING = '55555555-5555-5555-5555-555555555555';

interface SeedGroup {
  study_id: string;
  status: EnrolmentStatus;
  /** Generated participant numbers (mocks/profiles). */
  from: number;
  to: number;
  applied_at: string;
  reviewed_at: string | null;
}

/** Counts match studies.approved_count in mocks/studies.ts. */
const SEED_GROUPS: SeedGroup[] = [
  { study_id: MOOD, status: 'approved', from: 1, to: 18, applied_at: '2026-10-28T12:00:00Z', reviewed_at: '2026-11-01T09:00:00Z' },
  { study_id: MOOD, status: 'pending', from: 19, to: 22, applied_at: '2026-12-01T18:30:00Z', reviewed_at: null },
  { study_id: MOOD, status: 'rejected', from: 23, to: 23, applied_at: '2026-11-20T10:00:00Z', reviewed_at: '2026-11-21T09:00:00Z' },
  { study_id: STEPS, status: 'approved', from: 24, to: 31, applied_at: '2026-11-05T12:00:00Z', reviewed_at: '2026-11-10T09:00:00Z' },
  { study_id: MORNING, status: 'completed', from: 32, to: 37, applied_at: '2026-08-25T12:00:00Z', reviewed_at: '2026-08-28T09:00:00Z' },
];

const seedEnrolmentId = (n: number) => `30000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function seedEnrolments(): EnrolmentRow[] {
  return SEED_GROUPS.flatMap((g) =>
    Array.from({ length: g.to - g.from + 1 }, (_, i) => {
      const n = g.from + i;
      const sources = mockRecruitmentSources.filter((s) => s.study_id === g.study_id);
      return {
        id: seedEnrolmentId(n),
        study_id: g.study_id,
        participant_id: generatedParticipantId(n),
        source_id: sources.length ? sources[n % sources.length].id : null,
        status: g.status,
        applied_at: g.applied_at,
        consented_at: g.applied_at,
        reviewed_at: g.reviewed_at,
        reviewed_by: g.reviewed_at ? MOCK_RESEARCHER_ID : null,
        rejection_reason: g.status === 'rejected' ? 'Does not meet the eligibility criteria for this study.' : null,
        withdrawn_at: null,
      };
    }),
  );
}

/** Onboarding answers for every seeded enrolment, and task history for active ones (up to yesterday). */
function seedResponses(): TaskResponseRow[] {
  const rows: TaskResponseRow[] = [];
  const yesterday = addDays(today(), -1);
  for (const e of seedEnrolments()) {
    const rand = seededRandom(Number.parseInt(e.id.slice(-4), 10));
    const onboarding = mockTasks.find((t) => t.study_id === e.study_id && t.task_type === 'onboarding');
    if (onboarding) {
      rows.push({
        id: `${e.id.slice(0, 24)}9${e.id.slice(25)}`,
        task_id: onboarding.id,
        enrolment_id: e.id,
        due_date: e.applied_at.slice(0, 10),
        answers: sampleAnswers(mockTaskQuestions.filter((q) => q.task_id === onboarding.id), rand),
        submitted_at: e.applied_at,
      });
    }
    if (e.status !== 'approved') continue;
    const study = mockStudies.find((s) => s.id === e.study_id);
    if (!study) continue;
    // Each participant has their own completion rate (55–95%).
    const rate = 0.55 + rand() * 0.4;
    for (const o of occurrencesFor(study, mockTasks, e.reviewed_at)) {
      if (o.due_date > yesterday || rand() > rate) continue;
      rows.push(makeResponse(o.task_id, e.id, o.due_date, sampleAnswers(mockTaskQuestions.filter((q) => q.task_id === o.task_id), rand)));
    }
  }
  return rows;
}

function makeResponse(task_id: string, enrolment_id: string, due_date: string, answers: Json): TaskResponseRow {
  return { id: crypto.randomUUID(), task_id, enrolment_id, due_date, answers, submitted_at: `${due_date}T19:00:00Z` };
}

export const enrolmentsTable = mockTable<EnrolmentRow>('kv6014.mockEnrolments', seedEnrolments);
export const taskResponsesTable = mockTable<TaskResponseRow>('kv6014.mockTaskResponses', seedResponses);

export function listEnrolments(): EnrolmentRow[] {
  return enrolmentsTable.all();
}

export function listTaskResponses(): TaskResponseRow[] {
  return taskResponsesTable.all();
}

export function enrolmentsFor(participantId: string): EnrolmentRow[] {
  return listEnrolments().filter((e) => e.participant_id === participantId);
}

/** Creates a `pending` enrolment and its onboarding response in one go (apply_to_study). */
export function createPendingEnrolment(input: {
  study_id: string;
  participant_id: string;
  source_id: string | null;
  onboarding_task_id: string;
  answers: Json;
}): EnrolmentRow {
  const now = new Date();
  const enrolment: EnrolmentRow = {
    id: crypto.randomUUID(),
    study_id: input.study_id,
    participant_id: input.participant_id,
    source_id: input.source_id,
    status: 'pending',
    applied_at: now.toISOString(),
    consented_at: now.toISOString(),
    reviewed_at: null,
    reviewed_by: null,
    rejection_reason: null,
    withdrawn_at: null,
  };
  const response: TaskResponseRow = {
    id: crypto.randomUUID(),
    task_id: input.onboarding_task_id,
    enrolment_id: enrolment.id,
    due_date: now.toISOString().slice(0, 10),
    answers: input.answers,
    submitted_at: now.toISOString(),
  };
  enrolmentsTable.save([...listEnrolments(), enrolment]);
  taskResponsesTable.save([...listTaskResponses(), response]);
  return enrolment;
}

/** Saves a task response (D2). */
export function addTaskResponse(input: { task_id: string; enrolment_id: string; due_date: string; answers: Json }): TaskResponseRow {
  const row: TaskResponseRow = { id: crypto.randomUUID(), ...input, submitted_at: new Date().toISOString() };
  taskResponsesTable.save([...listTaskResponses(), row]);
  return row;
}

/**
 * DEV ONLY (role switcher): set a participant's enrolment in one study to a
 * status, or remove it with `null`. With `withProgress`, the approval is
 * backdated to the study start and past tasks are filled in, to show the
 * populated dashboard.
 */
export function setMockEnrolmentStatus(
  participantId: string,
  studyId: string,
  status: EnrolmentStatus | null,
  options: { withProgress?: boolean } = {},
): void {
  const old = listEnrolments().filter((e) => e.participant_id === participantId && e.study_id === studyId);
  const oldIds = new Set(old.map((e) => e.id));
  const others = listEnrolments().filter((e) => !oldIds.has(e.id));
  taskResponsesTable.save(listTaskResponses().filter((r) => !oldIds.has(r.enrolment_id)));
  if (status === null) {
    enrolmentsTable.save(others);
    return;
  }
  const study = mockStudies.find((s) => s.id === studyId);
  const now = new Date().toISOString();
  const reviewedAt = options.withProgress && study?.start_date ? `${study.start_date}T09:00:00Z` : now;
  const reviewed = status !== 'pending';
  const enrolment: EnrolmentRow = {
    id: crypto.randomUUID(),
    study_id: studyId,
    participant_id: participantId,
    source_id: null,
    status,
    applied_at: reviewed ? reviewedAt : now,
    consented_at: reviewed ? reviewedAt : now,
    reviewed_at: reviewed ? reviewedAt : null,
    reviewed_by: reviewed ? MOCK_RESEARCHER_ID : null,
    rejection_reason: status === 'rejected' ? 'Mock rejection (dev switcher)' : null,
    withdrawn_at: status === 'withdrawn' ? now : null,
  };
  enrolmentsTable.save([...others, enrolment]);

  if (options.withProgress && study && status === 'approved') {
    const yesterday = addDays(today(), -1);
    const recent = addDays(today(), -3);
    const rand = seededRandom(7);
    // ~90% done, but the last 3 days complete so the demo isn't "falling behind".
    const history = occurrencesFor(study, mockTasks, reviewedAt)
      .filter((o) => o.due_date <= yesterday && (o.period_end >= recent || rand() < 0.9))
      .map((o) => makeResponse(o.task_id, enrolment.id, o.due_date, sampleAnswers(mockTaskQuestions.filter((q) => q.task_id === o.task_id), rand)));
    taskResponsesTable.save([...listTaskResponses(), ...history]);
  }
}
