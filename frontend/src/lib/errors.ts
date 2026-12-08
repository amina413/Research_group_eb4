/** Thrown by services/supabase/* functions the backend hasn't marked ready yet. */
export class NotImplemented extends Error {
  constructor(feature: string) {
    super(`Not implemented yet: ${feature} (use VITE_USE_MOCKS=true until the backend is ready)`)
    this.name = 'NotImplemented'
  }
}

export type AuthErrorCode = 'invalid_credentials' | 'email_taken' | 'recovery_expired'

/** Expected auth failures. The UI picks its message from `code`, never from `message`. */
export class AuthError extends Error {
  readonly code: AuthErrorCode

  constructor(code: AuthErrorCode) {
    super(code)
    this.name = 'AuthError'
    this.code = code
  }
}

export type ApplyErrorCode = 'study_not_recruiting' | 'already_enrolled' | 'consent_required'

/** Expected apply_to_study failures (R-R3, R-R4, R-R8). The UI picks its message from `code`. */
export class ApplyError extends Error {
  readonly code: ApplyErrorCode

  constructor(code: ApplyErrorCode) {
    super(code)
    this.name = 'ApplyError'
    this.code = code
  }
}

export type StudyErrorCode = 'missing_dates' | 'not_draft' | 'not_found'

/** Expected study set-up failures (R-M3, R-M7). */
export class StudyError extends Error {
  readonly code: StudyErrorCode

  constructor(code: StudyErrorCode) {
    super(code)
    this.name = 'StudyError'
    this.code = code
  }
}

export type ReviewErrorCode = 'study_not_recruiting' | 'already_reviewed'

/** Expected approve_enrolment / reject_enrolment failures (R-R2, C7). */
export class ReviewError extends Error {
  readonly code: ReviewErrorCode

  constructor(code: ReviewErrorCode) {
    super(code)
    this.name = 'ReviewError'
    this.code = code
  }
}

export type WithdrawErrorCode = 'not_active'

/** Expected withdraw_enrolment failure: only pending or approved enrolments can be withdrawn (R-R10). */
export class WithdrawError extends Error {
  readonly code: WithdrawErrorCode

  constructor(code: WithdrawErrorCode) {
    super(code)
    this.name = 'WithdrawError'
    this.code = code
  }
}

export type TaskErrorCode = 'already_submitted' | 'not_open'

/** Expected task response failures (unique task_id + enrolment_id + due_date). */
export class TaskError extends Error {
  readonly code: TaskErrorCode

  constructor(code: TaskErrorCode) {
    super(code)
    this.name = 'TaskError'
    this.code = code
  }
}

export type QuotaErrorCode = 'duplicate' | 'invalid_question'

/** Expected study_quotas insert failures (unique answer per question; single_choice onboarding questions only). */
export class QuotaError extends Error {
  readonly code: QuotaErrorCode

  constructor(code: QuotaErrorCode) {
    super(code)
    this.name = 'QuotaError'
    this.code = code
  }
}
