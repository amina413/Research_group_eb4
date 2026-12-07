/**
 * Frontend constants (rule R-G1: hard-coded values live in one place per side).
 */

/** Minimum password length for sign-up. Supabase Auth's minimum must be set to match. */
export const PASSWORD_MIN_LENGTH = 8

/**
 * Name shown in the header. The designs still use "[name of brand]"; this matches
 * the page <title> until the team picks a name.
 */
export const BRAND_NAME = 'KV6014 Research Recruitment'

/** Data-use consent statement on the onboarding form (R-R8). */
export const CONSENT_STATEMENT =
  'I agree to my answers and study data being used for this research. I understand I can delete my account and my data at any time from Account settings.'
