// Real implementations. Fill these in only once the backend marks the feature ready.
import type {
  EnrolmentRow,
  NotificationRow,
  ParticipationSummary,
  ProfileRow,
  RecruitmentSourceRow,
  RewardRow,
  StudyLandingInfo,
  StudyQuotaRow,
  StudyRow,
  StudyStats,
  TaskResponseRow,
  UserRole,
} from '@contract/database.types';
import { RPC, TABLES } from '@contract/database.types';
import { NotImplemented } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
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

/** The signed-in user's profile, or null when signed out (A3). Waits on backend auth (A2). */
export async function getCurrentProfile(): Promise<ProfileRow | null> {
  throw new NotImplemented('getCurrentProfile');
}

/** A1. Waits on backend auth. */
export async function signUp(_input: SignUpInput): Promise<ProfileRow> {
  throw new NotImplemented('signUp');
}

/** A2. Waits on backend auth. */
export async function signIn(_input: SignInInput): Promise<ProfileRow> {
  throw new NotImplemented('signIn');
}

export async function requestPasswordReset(_email: string): Promise<void> {
  throw new NotImplemented('requestPasswordReset');
}

export async function hasPasswordRecovery(): Promise<boolean> {
  throw new NotImplemented('hasPasswordRecovery');
}

export async function updatePassword(_password: string): Promise<ProfileRow> {
  throw new NotImplemented('updatePassword');
}

/** A2. Waits on backend auth. */
export async function signOut(): Promise<void> {
  throw new NotImplemented('signOut');
}

export async function getStudyBySourceCode(code: string): Promise<StudyLandingInfo | null> {
  const { data, error } = await supabase.rpc(RPC.get_study_by_source_code, { p_code: code });
  if (error) throw error;
  return (data as StudyLandingInfo | null) ?? null;
}

export async function listMyStudies(): Promise<StudyRow[]> {
  const { data, error } = await supabase.from(TABLES.studies).select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data as StudyRow[];
}

/** C3. Waits on backend (and an RLS policy letting participants read a recruiting study's onboarding task). */
export async function getOnboardingQuestions(_studyId: string): Promise<OnboardingQuestionnaire | null> {
  throw new NotImplemented('getOnboardingQuestions');
}

/** C3. Will call RPC.apply_to_study. */
export async function applyToStudy(_input: ApplyToStudyInput): Promise<EnrolmentRow> {
  throw new NotImplemented('applyToStudy');
}

/** C4 / R-R5. Waits on backend. */
export async function listMyEnrolments(): Promise<EnrolmentRow[]> {
  throw new NotImplemented('listMyEnrolments');
}

/** Read from TABLES.studies (own study, admin, or enrolled participant: see backend notes). Waits on backend. */
export async function getStudy(_studyId: string): Promise<StudyRow | null> {
  throw new NotImplemented('getStudy');
}

/** B1. Insert into TABLES.studies; backend creates the default source + onboarding task. Waits on backend. */
export async function createStudy(_input: StudyInput): Promise<StudyRow> {
  throw new NotImplemented('createStudy');
}

/** B1. Update TABLES.studies. Waits on backend. */
export async function updateStudy(_studyId: string, _input: StudyInput): Promise<StudyRow> {
  throw new NotImplemented('updateStudy');
}

/** B2. draft → recruiting (R-M3). Waits on backend. */
export async function publishStudy(_studyId: string): Promise<StudyRow> {
  throw new NotImplemented('publishStudy');
}

/** B3. TABLES.recruitment_sources. Waits on backend. */
export async function listRecruitmentSources(_studyId: string): Promise<RecruitmentSourceRow[]> {
  throw new NotImplemented('listRecruitmentSources');
}

/** B3. Insert into TABLES.recruitment_sources. Waits on backend. */
export async function createRecruitmentSource(_studyId: string, _label: string): Promise<RecruitmentSourceRow> {
  throw new NotImplemented('createRecruitmentSource');
}

/** C6. RPC.get_study_stats. Waits on backend. */
export async function createStudyQuota(_studyId: string, _input: QuotaInput): Promise<StudyQuotaRow> {
  throw new NotImplemented('createStudyQuota');
}

export async function deleteStudyQuota(_quotaId: string): Promise<void> {
  throw new NotImplemented('deleteStudyQuota');
}

export async function getStudyStats(_studyId: string): Promise<StudyStats> {
  throw new NotImplemented('getStudyStats');
}

/** E1. TABLES.studies joined with TABLES.profiles (admin). Waits on backend. */
export async function listAllStudies(): Promise<AdminStudy[]> {
  throw new NotImplemented('listAllStudies');
}

/** C5. TABLES.enrolments + onboarding TABLES.task_responses. Waits on backend. */
export async function listStudyApplicants(_studyId: string): Promise<Applicant[]> {
  throw new NotImplemented('listStudyApplicants');
}

/** E3. Pending TABLES.enrolments on every study (admin). Waits on backend. */
export async function listPendingApplicants(): Promise<Applicant[]> {
  throw new NotImplemented('listPendingApplicants');
}

/** C5. RPC.approve_enrolment. Waits on backend. */
export async function approveEnrolment(_enrolmentId: string): Promise<EnrolmentRow> {
  throw new NotImplemented('approveEnrolment');
}

/** C5. RPC.reject_enrolment. Waits on backend. */
export async function rejectEnrolment(_enrolmentId: string, _reason: string): Promise<EnrolmentRow> {
  throw new NotImplemented('rejectEnrolment');
}

/** D10. RPC.withdraw_enrolment. Waits on backend. */
export async function withdrawEnrolment(_enrolmentId: string): Promise<EnrolmentRow> {
  throw new NotImplemented('withdrawEnrolment');
}

/** C8. TABLES.tasks, TABLES.task_questions, TABLES.task_responses. Waits on backend. */
export async function getStudyResponses(_studyId: string): Promise<StudyResponses> {
  throw new NotImplemented('getStudyResponses');
}

/** B5/B6. TABLES.tasks + TABLES.task_questions. Waits on backend. */
export async function listStudyTasks(_studyId: string): Promise<TaskWithQuestions[]> {
  throw new NotImplemented('listStudyTasks');
}

/** B5/B6. Upsert TABLES.tasks and replace TABLES.task_questions. Waits on backend. */
export async function saveTask(_studyId: string, _taskId: string | null, _input: TaskInput): Promise<TaskWithQuestions> {
  throw new NotImplemented('saveTask');
}

/** D1. Needs a backend view/RPC for today's due tasks (see backend notes). Waits on backend. */
export async function listTodayTasks(_enrolmentId: string): Promise<TodayTask[]> {
  throw new NotImplemented('listTodayTasks');
}

/** D1. TABLES.task_responses (own, RLS) + TABLES.tasks for titles, newest first. Waits on backend. */
export async function listRecentCheckIns(_enrolmentId: string, _limit: number): Promise<RecentCheckIn[]> {
  throw new NotImplemented('listRecentCheckIns');
}

/** D2. TABLES.tasks + TABLES.task_questions + today's period. Waits on backend. */
export async function getParticipantTask(_taskId: string): Promise<ParticipantTask | null> {
  throw new NotImplemented('getParticipantTask');
}

/** D2. Insert into TABLES.task_responses. Waits on backend. */
export async function submitTaskResponse(_input: SubmitTaskResponseInput): Promise<TaskResponseRow> {
  throw new NotImplemented('submitTaskResponse');
}

/** D1/D3/D4/D9. RPC.get_participation_summary. Waits on backend. */
export async function getParticipationSummary(_enrolmentId: string): Promise<ParticipationSummary> {
  throw new NotImplemented('getParticipationSummary');
}

/** B7/D5. TABLES.rewards. Waits on backend. */
export async function listStudyRewards(_studyId: string): Promise<RewardRow[]> {
  throw new NotImplemented('listStudyRewards');
}

/** B7. Update studies.payment_threshold_percent and replace TABLES.rewards (draft only, R-M7). Waits on backend. */
export async function saveRewards(_studyId: string, _input: RewardsInput): Promise<RewardRow[]> {
  throw new NotImplemented('saveRewards');
}

/** E4. TABLES.reward_claims + TABLES.rewards. Waits on backend. */
export async function listRewardClaims(_studyId: string | null): Promise<RewardClaimView[]> {
  throw new NotImplemented('listRewardClaims');
}

/** E4. Set reward_claims.status = issued, issued_at = now(). Waits on backend. */
export async function markRewardIssued(_claimId: string): Promise<void> {
  throw new NotImplemented('markRewardIssued');
}

/** D7. TABLES.notifications. Waits on backend. */
export async function listMyNotifications(): Promise<NotificationRow[]> {
  throw new NotImplemented('listMyNotifications');
}

/** D7. Set notifications.read_at. Waits on backend. */
export async function markNotificationRead(_notificationId: string): Promise<void> {
  throw new NotImplemented('markNotificationRead');
}

/** E2. TABLES.profiles (admin). Waits on backend. */
export async function listProfiles(): Promise<ProfileRow[]> {
  throw new NotImplemented('listProfiles');
}

/** A6. Update profiles.role (admin only, R-X4). Waits on backend. */
export async function updateUserRole(_userId: string, _role: UserRole): Promise<ProfileRow> {
  throw new NotImplemented('updateUserRole');
}

/** A4. Update own TABLES.profiles row. Waits on backend. */
export async function updateMyProfile(_input: ProfileInput): Promise<ProfileRow> {
  throw new NotImplemented('updateMyProfile');
}

/** A5. EDGE_FUNCTIONS.delete_account. Waits on backend. */
export async function deleteMyAccount(): Promise<void> {
  throw new NotImplemented('deleteMyAccount');
}
