import type {
  StudyQuotaRow,
  EnrolmentRow,
  Json,
  ProfileRow,
  RewardClaimRow,
  RewardRow,
  StudyRow,
  TaskQuestionRow,
  TaskResponseRow,
  TaskRow,
} from '@contract/database.types'

/** Inputs for service functions. Same shapes for mock/ and supabase/. */

/** A1 — field names match `profiles` where they map to it (full_name, email). */
export interface SignUpInput {
  full_name: string
  email: string
  password: string
}

/** A2 */
export interface SignInInput {
  email: string
  password: string
}

/** C3 — same argument names as the apply_to_study RPC. */
export interface ApplyToStudyInput {
  p_study_id: string
  /** recruitment_sources.code the participant came from; null if unknown. */
  p_source_code: string | null
  /** Shape B: answers keyed by task_questions.id. */
  p_answers: Json
  /** The participant ticked the data-use consent statement (R-R8). */
  p_consent: boolean
}

/** C3 — a study's onboarding task and its questions, ordered by position. */
export interface OnboardingQuestionnaire {
  task: TaskRow
  questions: TaskQuestionRow[]
}

/** A task and its questions, ordered by position (B5, B6, D2). */
export type TaskWithQuestions = OnboardingQuestionnaire

/** B1 — the editable `studies` columns. Status and approved_count are not set here. */
export type StudyInput = Pick<
  StudyRow,
  | 'title'
  | 'description'
  | 'eligibility_criteria'
  | 'target_participants'
  | 'start_date'
  | 'end_date'
  | 'payment_threshold_percent'
  | 'contact_name'
  | 'contact_email'
>

/** B5/B6 — a question as edited in the task builder. `id` is set when it already exists. */
export type QuestionInput = Pick<TaskQuestionRow, 'prompt' | 'question_type' | 'options' | 'is_required'> & { id?: string }

/** B5/B6 — the editable `tasks` columns plus its questions in order (position = index + 1). */
export type TaskInput = Pick<
  TaskRow,
  'title' | 'description' | 'task_type' | 'frequency' | 'counts_towards_progress' | 'is_active' | 'opens_at' | 'closes_at'
> & { questions: QuestionInput[] }

/** C5 — one applicant as a researcher/admin reviews them. No name or email (R-X8). */
export interface Applicant {
  enrolment: EnrolmentRow
  study_title: string
  source_label: string | null
  /** Onboarding questions with this applicant's answer (shape B value, undefined if skipped). */
  answers: { question: TaskQuestionRow; answer: Json | undefined }[]
}

/** C8 — every response for a study, for CSV export. */
export interface StudyResponses {
  tasks: TaskWithQuestions[]
  responses: TaskResponseRow[]
}

/** D1 — a progress task open today for the participant. */
/** D1 — one of the participant's own task_responses, with its task's title. */
export interface RecentCheckIn {
  response: TaskResponseRow
  task_title: string
}

export interface TodayTask {
  task: TaskRow
  /** task_responses.due_date for the current period. */
  due_date: string
  is_done: boolean
}

/** D2 — a task as the participant opens it. */
export interface ParticipantTask extends TaskWithQuestions {
  enrolment_id: string
  /** The current period's due_date, or null when the task isn't open today. */
  due_date: string | null
  already_submitted: boolean
}

/** D2 — same columns as task_responses. */
export type SubmitTaskResponseInput = Pick<TaskResponseRow, 'task_id' | 'enrolment_id' | 'due_date' | 'answers'>

/** B7 — a study's payment threshold and its milestone rewards. */
export interface RewardsInput {
  payment_threshold_percent: number
  rewards: Pick<RewardRow, 'title' | 'description' | 'reward_type' | 'completion_percent' | 'amount_pence'>[]
}

/** E4 — a reward claim with the reward and study it belongs to. */
export interface RewardClaimView {
  claim: RewardClaimRow
  reward: RewardRow
  study_title: string
}

/** E1 — a study with its owner's name (admin view). */
export interface AdminStudy {
  study: StudyRow
  researcher_name: string
}

/** A4, D8 — the profile fields a user can change; send only the ones being changed. */
export type ProfileInput = Partial<Pick<ProfileRow, 'full_name' | 'date_of_birth' | 'email_reminders'>>

/** C6 / R-R9 — a new quota for one answer to an onboarding single_choice question. */
export type QuotaInput = Pick<StudyQuotaRow, 'question_id' | 'choice_value' | 'target_count'>
