// Mock services (VITE_USE_MOCKS=true). Every function has the SAME signature
// as services/supabase/index.ts and behaves like the backend described in
// docs/04-data-contract.md and docs/03-business-rules.md.
import type {
  EnrolmentRow,
  NotificationRow,
  NotificationType,
  ParticipationSummary,
  ProfileRow,
  RecruitmentSourceRow,
  RewardRow,
  StudyLandingInfo,
  StudyQuotaRow,
  StudyRow,
  StudyStats,
  TaskQuestionRow,
  TaskResponseRow,
  TaskRow,
  UserRole,
} from '@contract/database.types';
import { ROUTES } from '@contract/routes';
import { ApplyError, AuthError, QuotaError, ReviewError, StudyError, TaskError, WithdrawError } from '@/lib/errors';
import { createAccount, deleteAccount, editProfile, findAccountByEmail, findProfileById, listProfiles as allProfiles, recoveringProfileId, setAccountPassword, startPasswordRecovery } from '@/mocks/accounts';
import { today } from '@/mocks/dates';
import { addTaskResponse, createPendingEnrolment, enrolmentsFor, enrolmentsTable, taskResponsesTable } from '@/mocks/enrolments';
import { participationSummary, scheduleFor, isDone, studyStats } from '@/mocks/progress';
import { studyQuotasTable } from '@/mocks/quotas';
import { recruitmentSourcesTable } from '@/mocks/recruitmentSources';
import { notificationsTable, rewardClaimsTable, rewardsTable } from '@/mocks/rewards';
import { getMockUserId, setMockUserId } from '@/mocks/session';
import { studiesTable } from '@/mocks/studies';
import { taskQuestionsTable, tasksTable } from '@/mocks/tasks';
import type {
  AdminStudy,
  Applicant,
  ApplyToStudyInput,
  OnboardingQuestionnaire,
  ParticipantTask,
  ProfileInput,
  QuotaInput,
  RewardClaimView,
  RewardsInput,
  SignInInput,
  SignUpInput,
  StudyInput,
  StudyResponses,
  SubmitTaskResponseInput,
  TaskInput,
  TaskWithQuestions,
  RecentCheckIn,
  TodayTask,
} from '@/services/types';

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

function requireUser(): ProfileRow {
  const id = getMockUserId();
  const profile = id ? findProfileById(id) : undefined;
  if (!profile) throw new Error('Not signed in');
  return profile;
}

function findStudy(studyId: string): StudyRow {
  const study = studiesTable.all().find((s) => s.id === studyId);
  if (!study) throw new StudyError('not_found');
  return study;
}

function withQuestions(task: TaskRow): TaskWithQuestions {
  const questions = taskQuestionsTable
    .all()
    .filter((q) => q.task_id === task.id)
    .sort((a, b) => a.position - b.position);
  return { task, questions };
}

function notify(user_id: string, type: NotificationType, title: string, body: string | null, link: string | null): void {
  const row: NotificationRow = { id: crypto.randomUUID(), user_id, type, title, body, link, read_at: null, created_at: new Date().toISOString() };
  notificationsTable.save([...notificationsTable.all(), row]);
}

/** recruitment_sources.code: unique, URL-safe, 8 chars (R-R1). */
function newSourceCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const taken = new Set(recruitmentSourcesTable.all().map((s) => s.code));
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const code = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
    if (!taken.has(code)) return code;
  }
}

// ---------- Auth (A1–A3) ----------

/** The signed-in user's profile, or null when signed out (A3). */
export async function getCurrentProfile(): Promise<ProfileRow | null> {
  await delay(100);
  const id = getMockUserId();
  return id ? (findProfileById(id) ?? null) : null;
}

/** A1 — creates a participant account and signs it in. */
export async function signUp(input: SignUpInput): Promise<ProfileRow> {
  await delay();
  if (findAccountByEmail(input.email)) throw new AuthError('email_taken');
  const profile = createAccount(input);
  setMockUserId(profile.id);
  return profile;
}

/** A2 */
export async function signIn(input: SignInInput): Promise<ProfileRow> {
  await delay();
  const account = findAccountByEmail(input.email);
  if (!account || account.password !== input.password) throw new AuthError('invalid_credentials');
  setMockUserId(account.profile.id);
  return account.profile;
}

/** A2 */
export async function signOut(): Promise<void> {
  await delay(100);
  setMockUserId(null);
}

/**
 * A7 — Supabase `resetPasswordForEmail` with `redirectTo` = /reset-password.
 * Always succeeds, so the page never reveals whether an email has an account.
 * The mock has no email: the "link" is opened by visiting /reset-password.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  await delay();
  const account = findAccountByEmail(email);
  if (account) startPasswordRecovery(account.profile.id);
}

/** A7 — true when the page was opened from a valid reset link (Supabase: a recovery session). */
export async function hasPasswordRecovery(): Promise<boolean> {
  await delay(100);
  return recoveringProfileId() !== null;
}

/** A7 — Supabase `updateUser({ password })`. Signs the user in, as Supabase does. */
export async function updatePassword(password: string): Promise<ProfileRow> {
  await delay();
  const id = recoveringProfileId();
  const profile = id ? findProfileById(id) : undefined;
  if (!id || !profile) throw new AuthError('recovery_expired');
  setAccountPassword(id, password);
  setMockUserId(id);
  return profile;
}

// ---------- Recruitment (C1–C4) ----------

/** get_study_by_source_code — never exposes researcher data (R-X5). */
export async function getStudyBySourceCode(code: string): Promise<StudyLandingInfo | null> {
  await delay();
  const source = recruitmentSourcesTable.all().find((s) => s.code === code);
  const study = source && studiesTable.all().find((s) => s.id === source.study_id);
  if (!study) return null;
  const rewards = rewardsTable.all().filter((r) => r.study_id === study.id);
  return {
    study_id: study.id,
    title: study.title,
    description: study.description,
    eligibility_criteria: study.eligibility_criteria,
    status: study.status,
    spots_left: Math.max(0, study.target_participants - study.approved_count),
    contact_name: study.contact_name,
    contact_email: study.contact_email,
    max_reward_pence: rewards.reduce((sum, r) => sum + (r.amount_pence ?? 0), 0),
    includes_device: rewards.some((r) => r.reward_type === 'device'),
    recruitment_closed_at: study.recruitment_closed_at,
  };
}

/** C3 — the study's single onboarding task and its questions. */
export async function getOnboardingQuestions(studyId: string): Promise<OnboardingQuestionnaire | null> {
  await delay();
  const task = tasksTable.all().find((t) => t.study_id === studyId && t.task_type === 'onboarding' && t.is_active);
  return task ? withQuestions(task) : null;
}

/** C3 — mirrors apply_to_study: creates a `pending` enrolment + the onboarding response. */
export async function applyToStudy(input: ApplyToStudyInput): Promise<EnrolmentRow> {
  await delay();
  const participantId = getMockUserId();
  if (!participantId) throw new Error('Not signed in');

  if (input.p_consent !== true) throw new ApplyError('consent_required'); // R-R8
  const study = studiesTable.all().find((s) => s.id === input.p_study_id);
  if (study?.status !== 'recruiting') throw new ApplyError('study_not_recruiting'); // R-R3
  if (enrolmentsFor(participantId).some((e) => e.study_id === study.id)) throw new ApplyError('already_enrolled'); // R-R4

  const task = tasksTable.all().find((t) => t.study_id === study.id && t.task_type === 'onboarding');
  if (!task) throw new Error('Study has no onboarding task');

  const source = recruitmentSourcesTable.all().find((s) => s.code === input.p_source_code && s.study_id === study.id);
  return createPendingEnrolment({
    study_id: study.id,
    participant_id: participantId,
    source_id: source?.id ?? null,
    onboarding_task_id: task.id,
    answers: input.p_answers,
  });
}

/** C4 / R-R5 — the signed-in participant's enrolments. */
export async function listMyEnrolments(): Promise<EnrolmentRow[]> {
  await delay(100);
  const participantId = getMockUserId();
  return participantId ? enrolmentsFor(participantId) : [];
}

// ---------- Studies (B1–B4) ----------

/** B1 — the signed-in researcher's studies, newest first (R-X3). */
export async function listMyStudies(): Promise<StudyRow[]> {
  await delay();
  const me = getMockUserId();
  return studiesTable
    .all()
    .filter((s) => s.researcher_id === me)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** A study by id (researcher's own, admin, or a participant enrolled in it). */
export async function getStudy(studyId: string): Promise<StudyRow | null> {
  await delay(150);
  return studiesTable.all().find((s) => s.id === studyId) ?? null;
}

/**
 * B1 — creates a `draft` study with its default recruitment source and an
 * onboarding task (one of each per study, contract §2.3/§2.4).
 */
export async function createStudy(input: StudyInput): Promise<StudyRow> {
  await delay();
  const me = requireUser();
  const now = new Date().toISOString();
  const study: StudyRow = { id: crypto.randomUUID(), researcher_id: me.id, ...input, approved_count: 0, status: 'draft', recruitment_closed_at: null, created_at: now, updated_at: now };
  studiesTable.upsert(study);
  recruitmentSourcesTable.upsert({ id: crypto.randomUUID(), study_id: study.id, label: 'Default link', code: newSourceCode(), is_default: true, created_at: now });
  const onboarding: TaskRow = {
    id: crypto.randomUUID(),
    study_id: study.id,
    title: 'Tell us about you',
    description: 'A few questions so the researcher can check you can take part.',
    task_type: 'onboarding',
    frequency: 'once',
    counts_towards_progress: false,
    is_active: true,
    opens_at: null,
    closes_at: null,
    created_at: now,
  };
  tasksTable.upsert(onboarding);
  taskQuestionsTable.upsert({
    id: crypto.randomUUID(),
    task_id: onboarding.id,
    position: 1,
    prompt: 'Age band',
    question_type: 'single_choice',
    options: { choices: [{ value: '18_24', label: '18–24' }, { value: '25_34', label: '25–34' }, { value: '35_54', label: '35–54' }, { value: '55_plus', label: '55 or over' }] },
    is_required: true,
  });
  return study;
}

/** B1 — edit a study. The payment threshold is locked once published (R-M7). */
export async function updateStudy(studyId: string, input: StudyInput): Promise<StudyRow> {
  await delay();
  const study = findStudy(studyId);
  if (study.status !== 'draft' && input.payment_threshold_percent !== study.payment_threshold_percent) throw new StudyError('not_draft');
  return studiesTable.upsert({ ...study, ...input, updated_at: new Date().toISOString() });
}

/** B2 — draft → recruiting. Needs both dates (R-M3). */
export async function publishStudy(studyId: string): Promise<StudyRow> {
  await delay();
  const study = findStudy(studyId);
  if (study.status !== 'draft') throw new StudyError('not_draft');
  if (!study.start_date || !study.end_date) throw new StudyError('missing_dates');
  return studiesTable.upsert({ ...study, status: 'recruiting', updated_at: new Date().toISOString() });
}

/** B3 — the study's QR code / link sources, default first. */
export async function listRecruitmentSources(studyId: string): Promise<RecruitmentSourceRow[]> {
  await delay(150);
  return recruitmentSourcesTable
    .all()
    .filter((s) => s.study_id === studyId)
    .sort((a, b) => Number(b.is_default) - Number(a.is_default) || a.created_at.localeCompare(b.created_at));
}

/** B3 — a new source with its own unique code (R-R1). */
export async function createRecruitmentSource(studyId: string, label: string): Promise<RecruitmentSourceRow> {
  await delay();
  findStudy(studyId);
  return recruitmentSourcesTable.upsert({
    id: crypto.randomUUID(),
    study_id: studyId,
    label,
    code: newSourceCode(),
    is_default: false,
    created_at: new Date().toISOString(),
  });
}

// ---------- Quotas (C6, R-R9) ----------

/** RLS stand-in (R-X3, R-X4): the study's researcher or an admin. */
function manageableStudy(studyId: string): StudyRow {
  const me = requireUser();
  const study = findStudy(studyId);
  if (me.role !== 'admin' && study.researcher_id !== me.id) throw new StudyError('not_found');
  return study;
}

/** Insert into study_quotas. Only single_choice questions on the study's onboarding task; one quota per answer. */
export async function createStudyQuota(studyId: string, input: QuotaInput): Promise<StudyQuotaRow> {
  await delay();
  manageableStudy(studyId);
  const onboarding = tasksTable.all().find((t) => t.study_id === studyId && t.task_type === 'onboarding');
  const question = taskQuestionsTable.all().find((q) => q.id === input.question_id);
  if (!onboarding || question?.task_id !== onboarding.id || question.question_type !== 'single_choice') throw new QuotaError('invalid_question');
  if (!Number.isInteger(input.target_count) || input.target_count < 1) throw new QuotaError('invalid_question');
  if (studyQuotasTable.all().some((q) => q.question_id === input.question_id && q.choice_value === input.choice_value)) throw new QuotaError('duplicate');
  return studyQuotasTable.upsert({ id: crypto.randomUUID(), study_id: studyId, ...input, created_at: new Date().toISOString() });
}

/** Delete from study_quotas. */
export async function deleteStudyQuota(quotaId: string): Promise<void> {
  await delay();
  const quota = studyQuotasTable.all().find((q) => q.id === quotaId);
  if (!quota) return;
  manageableStudy(quota.study_id);
  studyQuotasTable.save(studyQuotasTable.all().filter((q) => q.id !== quotaId));
}

/** C6 — get_study_stats. */
export async function getStudyStats(studyId: string): Promise<StudyStats> {
  await delay(200);
  return studyStats(studyId);
}

/** E1 — every study with its owner's name (admin). */
export async function listAllStudies(): Promise<AdminStudy[]> {
  await delay();
  const profiles = allProfiles();
  return studiesTable
    .all()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((study) => ({ study, researcher_name: profiles.find((p) => p.id === study.researcher_id)?.full_name ?? 'Unknown researcher' }));
}

// ---------- Review (C5, C8, E3) ----------

function toApplicant(enrolment: EnrolmentRow): Applicant {
  const study = studiesTable.all().find((s) => s.id === enrolment.study_id);
  const source = recruitmentSourcesTable.all().find((s) => s.id === enrolment.source_id);
  const onboarding = tasksTable.all().find((t) => t.study_id === enrolment.study_id && t.task_type === 'onboarding');
  const response = onboarding && taskResponsesTable.all().find((r) => r.enrolment_id === enrolment.id && r.task_id === onboarding.id);
  const answers = response?.answers;
  const record = typeof answers === 'object' && answers !== null && !Array.isArray(answers) ? answers : {};
  return {
    enrolment,
    study_title: study?.title ?? 'Unknown study',
    source_label: source?.label ?? null,
    answers: onboarding ? withQuestions(onboarding).questions.map((question) => ({ question, answer: record[question.id] })) : [],
  };
}

/** C5 — everyone who applied to a study, newest first. */
export async function listStudyApplicants(studyId: string): Promise<Applicant[]> {
  await delay();
  return enrolmentsTable
    .all()
    .filter((e) => e.study_id === studyId)
    .sort((a, b) => b.applied_at.localeCompare(a.applied_at))
    .map(toApplicant);
}

/** E3 — pending applicants on every study (admin). */
export async function listPendingApplicants(): Promise<Applicant[]> {
  await delay();
  return enrolmentsTable
    .all()
    .filter((e) => e.status === 'pending')
    .sort((a, b) => a.applied_at.localeCompare(b.applied_at))
    .map(toApplicant);
}

function reviewable(enrolmentId: string): EnrolmentRow {
  const enrolment = enrolmentsTable.all().find((e) => e.id === enrolmentId);
  if (!enrolment) throw new Error('Enrolment not found');
  if (enrolment.status !== 'pending') throw new ReviewError('already_reviewed');
  return enrolment;
}

/** C5 — approve_enrolment: bumps approved_count and closes recruitment at the target (R-R2, C7). */
export async function approveEnrolment(enrolmentId: string): Promise<EnrolmentRow> {
  await delay();
  const me = requireUser();
  const enrolment = reviewable(enrolmentId);
  const study = findStudy(enrolment.study_id);
  if (study.status !== 'recruiting') throw new ReviewError('study_not_recruiting');

  const now = new Date().toISOString();
  const approved: EnrolmentRow = { ...enrolment, status: 'approved', reviewed_at: now, reviewed_by: me.id };
  enrolmentsTable.upsert(approved);
  const approvedCount = study.approved_count + 1;
  const full = approvedCount >= study.target_participants;
  studiesTable.upsert({
    ...study,
    approved_count: approvedCount,
    status: full ? 'full' : study.status,
    recruitment_closed_at: full ? now : study.recruitment_closed_at,
    updated_at: now,
  });

  notify(enrolment.participant_id, 'enrolment_approved', `You're in: ${study.title}`, 'Your first tasks are on your dashboard.', ROUTES.participant);
  if (full) notify(study.researcher_id, 'study_full', `${study.title} is full`, 'Recruitment closed automatically at the target.', ROUTES.researcherStudy(study.id));
  return approved;
}

/** C5 — reject_enrolment with a reason. */
export async function rejectEnrolment(enrolmentId: string, reason: string): Promise<EnrolmentRow> {
  await delay();
  const me = requireUser();
  const enrolment = reviewable(enrolmentId);
  const study = findStudy(enrolment.study_id);
  const rejected: EnrolmentRow = { ...enrolment, status: 'rejected', reviewed_at: new Date().toISOString(), reviewed_by: me.id, rejection_reason: reason };
  enrolmentsTable.upsert(rejected);
  notify(enrolment.participant_id, 'enrolment_rejected', `Update on ${study.title}`, reason, ROUTES.participant);
  return rejected;
}

/**
 * D10 — withdraw_enrolment (R-R10): the participant leaves a study. A place
 * they held goes back to the study, and a full study starts recruiting again.
 */
export async function withdrawEnrolment(enrolmentId: string): Promise<EnrolmentRow> {
  await delay();
  const enrolment = enrolmentsTable.all().find((e) => e.id === enrolmentId && e.participant_id === getMockUserId());
  if (!enrolment) throw new Error('Not your enrolment');
  if (enrolment.status !== 'pending' && enrolment.status !== 'approved') throw new WithdrawError('not_active');

  const now = new Date().toISOString();
  const withdrawn: EnrolmentRow = { ...enrolment, status: 'withdrawn', withdrawn_at: now };
  enrolmentsTable.upsert(withdrawn);
  const study = findStudy(enrolment.study_id);
  if (enrolment.status === 'approved') {
    const reopen = study.status === 'full';
    studiesTable.upsert({
      ...study,
      approved_count: Math.max(0, study.approved_count - 1),
      status: reopen ? 'recruiting' : study.status,
      recruitment_closed_at: reopen ? null : study.recruitment_closed_at,
      updated_at: now,
    });
  }
  notify(study.researcher_id, 'general', `A participant left ${study.title}`, null, ROUTES.researcherStudyParticipants(study.id));
  return withdrawn;
}

/** C8 — every task and response for a study, for CSV export. */
export async function getStudyResponses(studyId: string): Promise<StudyResponses> {
  await delay();
  const tasks = tasksTable.all().filter((t) => t.study_id === studyId).map(withQuestions);
  const enrolmentIds = new Set(enrolmentsTable.all().filter((e) => e.study_id === studyId).map((e) => e.id));
  const responses = taskResponsesTable.all().filter((r) => enrolmentIds.has(r.enrolment_id));
  return { tasks, responses };
}

// ---------- Tasks (B5, B6, D1, D2) ----------

/** B5/B6 — a study's tasks with questions; onboarding first, then oldest first. */
export async function listStudyTasks(studyId: string): Promise<TaskWithQuestions[]> {
  await delay();
  return tasksTable
    .all()
    .filter((t) => t.study_id === studyId)
    .sort((a, b) => Number(b.task_type === 'onboarding') - Number(a.task_type === 'onboarding') || a.created_at.localeCompare(b.created_at))
    .map(withQuestions);
}

/** B5/B6 — create (taskId null) or update a task and replace its questions. */
export async function saveTask(studyId: string, taskId: string | null, input: TaskInput): Promise<TaskWithQuestions> {
  await delay();
  findStudy(studyId);
  const existing = taskId ? tasksTable.all().find((t) => t.id === taskId) : undefined;
  if (taskId && !existing) throw new Error('Task not found');
  // Exactly one onboarding task per study, and it never counts towards progress (R-M1).
  const isOnboarding = existing?.task_type === 'onboarding';
  if (!isOnboarding && input.task_type === 'onboarding') throw new Error('A study has exactly one onboarding task');

  const { questions, ...fields } = input;
  const task: TaskRow = {
    id: existing?.id ?? crypto.randomUUID(),
    study_id: studyId,
    created_at: existing?.created_at ?? new Date().toISOString(),
    ...fields,
    task_type: isOnboarding ? 'onboarding' : fields.task_type,
    counts_towards_progress: isOnboarding ? false : fields.counts_towards_progress,
    frequency: isOnboarding ? 'once' : fields.frequency,
  };
  tasksTable.upsert(task);
  const rows: TaskQuestionRow[] = questions.map((q, i) => ({
    id: q.id ?? crypto.randomUUID(),
    task_id: task.id,
    position: i + 1,
    prompt: q.prompt,
    question_type: q.question_type,
    options: q.options,
    is_required: q.is_required,
  }));
  taskQuestionsTable.save([...taskQuestionsTable.all().filter((q) => q.task_id !== task.id), ...rows]);
  return { task, questions: rows };
}

function myEnrolmentFor(studyId: string): EnrolmentRow | undefined {
  const me = getMockUserId();
  return enrolmentsTable.all().find((e) => e.participant_id === me && e.study_id === studyId && e.status === 'approved');
}

/** D1 — progress tasks open today for an enrolment. */
export async function listTodayTasks(enrolmentId: string): Promise<TodayTask[]> {
  await delay(200);
  const enrolment = enrolmentsTable.all().find((e) => e.id === enrolmentId);
  if (!enrolment) return [];
  const schedule = scheduleFor(enrolment);
  const t = today();
  const tasks = tasksTable.all();
  return schedule.occurrences
    .filter((o) => o.due_date <= t && t <= o.period_end)
    .flatMap((o) => {
      const task = tasks.find((x) => x.id === o.task_id);
      return task ? [{ task, due_date: o.due_date, is_done: isDone(schedule, o) }] : [];
    });
}

/** D1 — the signed-in participant's latest responses on one enrolment, newest first. */
export async function listRecentCheckIns(enrolmentId: string, limit: number): Promise<RecentCheckIn[]> {
  await delay(200);
  const enrolment = enrolmentsTable.all().find((e) => e.id === enrolmentId && e.participant_id === getMockUserId());
  if (!enrolment) return [];
  const tasks = tasksTable.all().filter((t) => t.task_type !== 'onboarding');
  return taskResponsesTable
    .all()
    .filter((r) => r.enrolment_id === enrolment.id && tasks.some((t) => t.id === r.task_id))
    .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
    .slice(0, limit)
    .map((response) => ({ response, task_title: tasks.find((t) => t.id === response.task_id)?.title ?? 'Task' }));
}

/** D2 — a task for the signed-in participant, with today's period if open. */
export async function getParticipantTask(taskId: string): Promise<ParticipantTask | null> {
  await delay();
  const task = tasksTable.all().find((t) => t.id === taskId && t.task_type !== 'onboarding' && t.is_active);
  const enrolment = task && myEnrolmentFor(task.study_id);
  if (!task || !enrolment) return null;
  const schedule = scheduleFor(enrolment);
  const t = today();
  const open = schedule.occurrences.find((o) => o.task_id === task.id && o.due_date <= t && t <= o.period_end);
  return {
    ...withQuestions(task),
    enrolment_id: enrolment.id,
    due_date: open?.due_date ?? null,
    already_submitted: open ? isDone(schedule, open) : false,
  };
}

/** D2 — insert into task_responses (one per task per period). */
export async function submitTaskResponse(input: SubmitTaskResponseInput): Promise<TaskResponseRow> {
  await delay();
  const enrolment = enrolmentsTable.all().find((e) => e.id === input.enrolment_id && e.participant_id === getMockUserId());
  if (!enrolment) throw new Error('Not your enrolment');
  if (enrolment.status !== 'approved') throw new TaskError('not_open'); // R-R10: no tasks after withdrawing
  const schedule = scheduleFor(enrolment);
  const t = today();
  const open = schedule.occurrences.find((o) => o.task_id === input.task_id && o.due_date === input.due_date && o.due_date <= t && t <= o.period_end);
  if (!open) throw new TaskError('not_open');
  if (isDone(schedule, open)) throw new TaskError('already_submitted');
  return addTaskResponse(input);
}

/** D1, D3, D4, D9 — get_participation_summary. */
export async function getParticipationSummary(enrolmentId: string): Promise<ParticipationSummary> {
  await delay(200);
  const summary = participationSummary(enrolmentId);
  if (!summary) throw new Error('Enrolment not found');
  return summary;
}

// ---------- Rewards (B7, D5, E4) ----------

/** B7, D5 — a study's milestone rewards, lowest milestone first. */
export async function listStudyRewards(studyId: string): Promise<RewardRow[]> {
  await delay(150);
  return rewardsTable
    .all()
    .filter((r) => r.study_id === studyId)
    .sort((a, b) => a.completion_percent - b.completion_percent);
}

/** B7 — replace a draft study's threshold and rewards (R-M4–R-M7). */
export async function saveRewards(studyId: string, input: RewardsInput): Promise<RewardRow[]> {
  await delay();
  const study = findStudy(studyId);
  if (study.status !== 'draft') throw new StudyError('not_draft'); // R-M7
  const threshold = input.payment_threshold_percent;
  for (const r of input.rewards) {
    const okStep = r.completion_percent % 10 === 0 && r.completion_percent >= 10 && r.completion_percent <= 100;
    const okThreshold = r.completion_percent >= threshold; // R-M6
    const okDevice = r.reward_type !== 'device' || r.completion_percent === 100; // R-M5
    const okAmount = r.reward_type !== 'voucher' || (r.amount_pence !== null && r.amount_pence >= 0);
    if (!okStep || !okThreshold || !okDevice || !okAmount) throw new Error('Invalid reward');
  }
  if (new Set(input.rewards.map((r) => r.completion_percent)).size !== input.rewards.length) throw new Error('One reward per milestone');

  const now = new Date().toISOString();
  studiesTable.upsert({ ...study, payment_threshold_percent: threshold, updated_at: now });
  const rows: RewardRow[] = input.rewards.map((r) => ({ id: crypto.randomUUID(), study_id: studyId, created_at: now, ...r }));
  rewardsTable.save([...rewardsTable.all().filter((r) => r.study_id !== studyId), ...rows]);
  return rows.sort((a, b) => a.completion_percent - b.completion_percent);
}

/**
 * E4 — unlocked and issued claims for one study, or every study when null
 * (admin). Runs the mock evaluate_progress first so new milestones appear.
 */
export async function listRewardClaims(studyId: string | null): Promise<RewardClaimView[]> {
  await delay();
  const enrolments = enrolmentsTable.all().filter((e) => e.status === 'approved' && (studyId === null || e.study_id === studyId));
  for (const e of enrolments) participationSummary(e.id);
  const ids = new Set(enrolmentsTable.all().filter((e) => studyId === null || e.study_id === studyId).map((e) => e.id));
  const rewards = rewardsTable.all();
  const studies = studiesTable.all();
  return rewardClaimsTable
    .all()
    .filter((c) => ids.has(c.enrolment_id) && c.status !== 'locked')
    .flatMap((claim) => {
      const reward = rewards.find((r) => r.id === claim.reward_id);
      if (!reward) return [];
      return [{ claim, reward, study_title: studies.find((s) => s.id === reward.study_id)?.title ?? 'Unknown study' }];
    })
    .sort((a, b) => Number(a.claim.status === 'issued') - Number(b.claim.status === 'issued') || (a.claim.unlocked_at ?? '').localeCompare(b.claim.unlocked_at ?? ''));
}

/** E4 — unlocked → issued (R-P4). */
export async function markRewardIssued(claimId: string): Promise<void> {
  await delay();
  const claim = rewardClaimsTable.all().find((c) => c.id === claimId);
  if (claim?.status !== 'unlocked') throw new Error('Only unlocked rewards can be issued');
  rewardClaimsTable.upsert({ ...claim, status: 'issued', issued_at: new Date().toISOString() });
}

// ---------- Notifications (D7) ----------

/** D7 — the signed-in user's notifications, newest first. */
export async function listMyNotifications(): Promise<NotificationRow[]> {
  await delay(150);
  const me = getMockUserId();
  return notificationsTable
    .all()
    .filter((n) => n.user_id === me)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** D7 — set read_at. */
export async function markNotificationRead(notificationId: string): Promise<void> {
  await delay(100);
  const n = notificationsTable.all().find((x) => x.id === notificationId && x.user_id === getMockUserId());
  if (n && !n.read_at) notificationsTable.upsert({ ...n, read_at: new Date().toISOString() });
}

// ---------- Admin + account (A4–A6, E2) ----------

/** E2 — every user (admin). */
export async function listProfiles(): Promise<ProfileRow[]> {
  await delay();
  return allProfiles().sort((a, b) => a.full_name.localeCompare(b.full_name));
}

/** A6 — only admins change roles, never their own (R-X4). */
export async function updateUserRole(userId: string, role: UserRole): Promise<ProfileRow> {
  await delay();
  const me = requireUser();
  if (me.role !== 'admin') throw new Error('Only admins can change roles');
  if (me.id === userId) throw new Error('Admins cannot change their own role');
  const updated = editProfile(userId, { role });
  if (!updated) throw new Error('User not found');
  return updated;
}

/** A4 — edit the signed-in user's profile. */
export async function updateMyProfile(input: ProfileInput): Promise<ProfileRow> {
  await delay();
  const me = requireUser();
  const updated = editProfile(me.id, input);
  if (!updated) throw new Error('User not found');
  return updated;
}

/** A5 — delete-account Edge Function: removes the user and signs them out (R-X7). */
export async function deleteMyAccount(): Promise<void> {
  await delay();
  const me = requireUser();
  deleteAccount(me.id);
  setMockUserId(null);
}
