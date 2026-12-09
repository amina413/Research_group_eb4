/**
 * FAKE DEV DATA — mock sign-in accounts for VITE_USE_MOCKS=true only.
 * The password below is a well-known dev value shown in the dev role switcher.
 * NEVER reuse it for real or seeded Supabase accounts.
 *
 * Accounts created through the sign-up form are kept in localStorage so they
 * survive a reload. Passwords are stored in plain text because this is mock data.
 */
import type { ProfileRow } from '@contract/database.types';
import { generatedParticipants, mockProfiles } from '@/mocks/profiles';

export const MOCK_DEV_PASSWORD = 'password123';

interface MockAccount {
  profile: ProfileRow;
  password: string;
}

const STORAGE_KEY = 'kv6014.mockAccounts';

const presetAccounts: MockAccount[] = [...Object.values(mockProfiles), ...generatedParticipants].map((profile) => ({
  profile,
  password: MOCK_DEV_PASSWORD,
}));

const EDITS_KEY = 'kv6014.mockProfileEdits';
const PASSWORDS_KEY = 'kv6014.mockPasswordChanges';
const RECOVERY_KEY = 'kv6014.mockPasswordRecovery';
const DELETED_KEY = 'kv6014.mockDeletedAccounts';

type ProfileEdit = Partial<Pick<ProfileRow, 'role' | 'full_name' | 'date_of_birth' | 'email_reminders' | 'updated_at'>>;

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked — the change just won't survive a reload.
  }
}

function isMockAccount(value: unknown): value is MockAccount {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<MockAccount>;
  return typeof v.password === 'string' && typeof v.profile?.id === 'string' && typeof v.profile.email === 'string';
}

function loadRegistered(): MockAccount[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isMockAccount) : [];
  } catch {
    return [];
  }
}

function saveRegistered(accounts: MockAccount[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Storage blocked — the account just won't survive a reload.
  }
}

function allAccounts(): MockAccount[] {
  const edits = loadJson<Record<string, ProfileEdit>>(EDITS_KEY, {});
  const deleted = new Set(loadJson<string[]>(DELETED_KEY, []));
  const passwords = loadJson<Record<string, string>>(PASSWORDS_KEY, {});
  return [...presetAccounts, ...loadRegistered()]
    .filter((a) => !deleted.has(a.profile.id))
    .map((a) => (passwords[a.profile.id] ? { ...a, password: passwords[a.profile.id] } : a))
    .map((a) => (edits[a.profile.id] ? { ...a, profile: { ...a.profile, ...edits[a.profile.id] } } : a));
}

/** Every profile (admin view, E2). */
export function listProfiles(): ProfileRow[] {
  return allAccounts().map((a) => a.profile);
}

/** Change a profile's role, name or date of birth (A4, A6). */
export function editProfile(id: string, edit: ProfileEdit): ProfileRow | undefined {
  const edits = loadJson<Record<string, ProfileEdit>>(EDITS_KEY, {});
  edits[id] = { ...edits[id], ...edit, updated_at: new Date().toISOString() };
  saveJson(EDITS_KEY, edits);
  return findProfileById(id);
}

/** delete-account (A5): the account can no longer sign in or be listed. */
export function deleteAccount(id: string): void {
  saveJson(DELETED_KEY, [...loadJson<string[]>(DELETED_KEY, []), id]);
}

const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function findAccountByEmail(email: string): MockAccount | undefined {
  return allAccounts().find((a) => sameEmail(a.profile.email, email));
}

export function findProfileById(id: string): ProfileRow | undefined {
  return allAccounts().find((a) => a.profile.id === id)?.profile;
}

/** Creates a participant account (A1: new sign-ups are always participants). */
export function createAccount(input: { full_name: string; email: string; password: string }): ProfileRow {
  const now = new Date().toISOString();
  const profile: ProfileRow = {
    id: crypto.randomUUID(),
    role: 'participant',
    full_name: input.full_name,
    email: input.email.trim(),
    date_of_birth: null,
    email_reminders: true,
    created_at: now,
    updated_at: now,
  };
  saveRegistered([...loadRegistered(), { profile, password: input.password }]);
  return profile;
}

/** Password reset (A7): stands in for the emailed recovery link. */
export function startPasswordRecovery(profileId: string): void {
  saveJson(RECOVERY_KEY, profileId);
}

/** The account whose reset link was "opened", if any. */
export function recoveringProfileId(): string | null {
  const id = loadJson<string | null>(RECOVERY_KEY, null);
  return id && findProfileById(id) ? id : null;
}

/** Sets a new password and uses up the recovery link. */
export function setAccountPassword(profileId: string, password: string): void {
  saveJson(PASSWORDS_KEY, { ...loadJson<Record<string, string>>(PASSWORDS_KEY, {}), [profileId]: password });
  try {
    localStorage.removeItem(RECOVERY_KEY);
  } catch {
    // ignore
  }
}
