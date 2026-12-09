/**
 * Mock of the backend's progress logic: get_participation_summary,
 * get_study_stats and evaluate_progress (rules R-M1–R-M9). The real versions
 * are database functions; the UI only displays what they return (R-P5).
 */
import type {
  EnrolmentRow,
  Json,
  MilestoneReward,
  QuotaProgress,
  ParticipationSummary,
  RewardRow,
  StudyRow,
  StudyStats,
} from '@contract/database.types';
import { ROUTES } from '@contract/routes';
import { addDays, today } from '@/mocks/dates';
import { enrolmentsTable, taskResponsesTable } from '@/mocks/enrolments';
import { recruitmentSourcesTable } from '@/mocks/recruitmentSources';
import { notificationsTable, rewardClaimsTable, rewardsTable } from '@/mocks/rewards';
import { occurrencesFor, type Occurrence } from '@/mocks/schedule';
import { studiesTable } from '@/mocks/studies';
import { studyQuotasTable } from '@/mocks/quotas';
import { taskQuestionsTable, tasksTable } from '@/mocks/tasks';

/** R-M9 window (R-G1: one place per side). */
export const FALLING_BEHIND_DAYS = 3;
/** "Active this week" on the researcher dashboard: a response in the last 7 days, today included. */
export const ACTIVE_WINDOW_DAYS = 7;

const responseKey = (taskId: string, dueDate: string) => `${taskId}|${dueDate}`;

export interface EnrolmentSchedule {
  occurrences: Occurrence[];
  done: Set<string>;
}

export function scheduleFor(enrolment: EnrolmentRow): EnrolmentSchedule {
  const study = studiesTable.all().find((s) => s.id === enrolment.study_id);
  const occurrences = study && enrolment.status !== 'pending' && enrolment.status !== 'rejected'
    ? occurrencesFor(study, tasksTable.all(), enrolment.reviewed_at)
    : [];
  const done = new Set(
    taskResponsesTable
      .all()
      .filter((r) => r.enrolment_id === enrolment.id)
      .map((r) => responseKey(r.task_id, r.due_date)),
  );
  return { occurrences, done };
}

export const isDone = (s: EnrolmentSchedule, o: Occurrence) => s.done.has(responseKey(o.task_id, o.due_date));

function toMilestone(r: RewardRow): MilestoneReward {
  return { reward_id: r.id, completion_percent: r.completion_percent, title: r.title, reward_type: r.reward_type, amount_pence: r.amount_pence };
}

/**
 * evaluate_progress for one enrolment (R-M8): reached milestones get an
 * `unlocked` claim once, plus a reward_unlocked notification. Claims never re-lock.
 */
function unlockReachedMilestones(enrolment: EnrolmentRow, study: StudyRow, completion: number): void {
  const claims = rewardClaimsTable.all();
  const mine = new Set(claims.filter((c) => c.enrolment_id === enrolment.id).map((c) => c.reward_id));
  const reached = rewardsTable
    .all()
    .filter((r) => r.study_id === study.id && r.completion_percent <= completion && r.completion_percent >= study.payment_threshold_percent)
    .filter((r) => !mine.has(r.id));
  if (reached.length === 0) return;
  const now = new Date().toISOString();
  rewardClaimsTable.save([
    ...claims,
    ...reached.map((r) => ({ id: crypto.randomUUID(), reward_id: r.id, enrolment_id: enrolment.id, status: 'unlocked' as const, unlocked_at: now, issued_at: null })),
  ]);
  notificationsTable.save([
    ...notificationsTable.all(),
    ...reached.map((r) => ({
      id: crypto.randomUUID(),
      user_id: enrolment.participant_id,
      type: 'reward_unlocked' as const,
      title: `You unlocked a reward: ${r.title}`,
      body: `You reached ${r.completion_percent}% of ${study.title}.`,
      link: ROUTES.participantRewards,
      read_at: null,
      created_at: now,
    })),
  ]);
}

/** get_participation_summary (contract §4). */
export function participationSummary(enrolmentId: string): ParticipationSummary | null {
  const enrolment = enrolmentsTable.all().find((e) => e.id === enrolmentId);
  if (!enrolment) return null;
  const study = studiesTable.all().find((s) => s.id === enrolment.study_id);
  if (!study) return null;

  const schedule = scheduleFor(enrolment);
  const total = schedule.occurrences.length;
  const completed = schedule.occurrences.filter((o) => isDone(schedule, o)).length;
  const completion = total === 0 ? 0 : Math.floor((completed / total) * 100); // R-M1

  // R-R10: nothing new unlocks after withdrawing; what was unlocked stays.
  if (enrolment.status === 'approved') unlockReachedMilestones(enrolment, study, completion);

  const rewards = rewardsTable
    .all()
    .filter((r) => r.study_id === study.id && r.completion_percent >= study.payment_threshold_percent)
    .sort((a, b) => a.completion_percent - b.completion_percent);
  const claims = rewardClaimsTable.all().filter((c) => c.enrolment_id === enrolment.id && c.status !== 'locked');
  const unlocked = rewards.flatMap((r) => {
    const claim = claims.find((c) => c.reward_id === r.id);
    return claim && claim.status !== 'locked' ? [{ ...toMilestone(r), status: claim.status }] : [];
  });
  const next = rewards.find((r) => r.completion_percent > completion && !claims.some((c) => c.reward_id === r.id));

  // R-M9: a progress task due in the last 3 days was missed.
  const t = today();
  const windowStart = addDays(t, -FALLING_BEHIND_DAYS);
  const behind = schedule.occurrences.some((o) => o.period_end >= windowStart && o.period_end < t && !isDone(schedule, o));

  return {
    enrolment_id: enrolment.id,
    completion_percent: completion,
    completed_count: completed,
    total_count: total,
    payment_threshold_percent: study.payment_threshold_percent,
    earned_pence: unlocked.reduce((sum, m) => sum + (m.amount_pence ?? 0), 0),
    unlocked_milestones: unlocked,
    next_milestone: next ? toMilestone(next) : null,
    owed_pence: unlocked.filter((m) => m.status === 'unlocked').reduce((sum, m) => sum + (m.amount_pence ?? 0), 0),
    is_behind_schedule: behind,
  };
}

/** get_study_stats (contract §4). */
export function studyStats(studyId: string): StudyStats {
  const enrolments = enrolmentsTable.all().filter((e) => e.study_id === studyId);
  const count = (...statuses: EnrolmentRow['status'][]) => enrolments.filter((e) => statuses.includes(e.status)).length;
  const sources = recruitmentSourcesTable.all().filter((s) => s.study_id === studyId);
  return {
    applied: enrolments.length,
    pending: count('pending'),
    approved: count('approved', 'completed'),
    rejected: count('rejected'),
    withdrawn: count('withdrawn'),
    active_this_week: activeThisWeek(enrolments),
    by_source: sources.map((s) => ({ label: s.label, code: s.code, count: enrolments.filter((e) => e.source_id === s.id).length })),
    quotas: quotaProgress(studyId, enrolments),
    ...rewardsOwed(enrolments),
  };
}

/** Approved enrolments with a progress-task response submitted in the last 7 days. */
function activeThisWeek(enrolments: EnrolmentRow[]): number {
  const since = addDays(today(), -(ACTIVE_WINDOW_DAYS - 1));
  const progressTasks = new Set(tasksTable.all().filter((t) => t.counts_towards_progress).map((t) => t.id));
  const active = new Set(
    taskResponsesTable
      .all()
      .filter((r) => progressTasks.has(r.task_id) && r.submitted_at.slice(0, 10) >= since)
      .map((r) => r.enrolment_id),
  );
  return enrolments.filter((e) => e.status === 'approved' && active.has(e.id)).length;
}

/** Unlocked (not yet issued) claims on this study's enrolments, and their total. */
function rewardsOwed(enrolments: EnrolmentRow[]): Pick<StudyStats, 'rewards_owed_count' | 'rewards_owed_pence'> {
  // Stand-in for evaluate_progress (R-M8): unlock claims for milestones already reached.
  for (const e of enrolments) if (e.status === 'approved') participationSummary(e.id);
  const ids = new Set(enrolments.map((e) => e.id));
  const rewards = rewardsTable.all();
  const owed = rewardClaimsTable.all().filter((c) => ids.has(c.enrolment_id) && c.status === 'unlocked');
  return {
    rewards_owed_count: owed.length,
    rewards_owed_pence: owed.reduce((sum, c) => sum + (rewards.find((r) => r.id === c.reward_id)?.amount_pence ?? 0), 0),
  };
}

/** R-R9: approved enrolments whose onboarding answer to the quota's question is the quota's choice. */
function quotaProgress(studyId: string, enrolments: EnrolmentRow[]): QuotaProgress[] {
  const approved = enrolments.filter((e) => e.status === 'approved' || e.status === 'completed');
  const responses = taskResponsesTable.all();
  const questions = taskQuestionsTable.all();
  return studyQuotasTable
    .all()
    .filter((q) => q.study_id === studyId)
    .flatMap((quota) => {
      const question = questions.find((q) => q.id === quota.question_id);
      if (!question) return [];
      const answer = (e: EnrolmentRow) => {
        const a = responses.find((r) => r.enrolment_id === e.id && r.task_id === question.task_id)?.answers;
        return typeof a === 'object' && a !== null && !Array.isArray(a) ? a[question.id] : undefined;
      };
      return [
        {
          quota_id: quota.id,
          question_id: question.id,
          prompt: question.prompt,
          choice_value: quota.choice_value,
          choice_label: choiceLabel(question.options, quota.choice_value),
          target_count: quota.target_count,
          approved_count: approved.filter((e) => answer(e) === quota.choice_value).length,
        },
      ];
    })
    .sort((a, b) => a.prompt.localeCompare(b.prompt));
}

function choiceLabel(options: Json | null, value: string): string {
  const choices = typeof options === 'object' && options !== null && !Array.isArray(options) ? options.choices : undefined;
  const found = Array.isArray(choices)
    ? choices.find((c) => typeof c === 'object' && c !== null && !Array.isArray(c) && c.value === value)
    : undefined;
  return found && typeof found === 'object' && !Array.isArray(found) && typeof found.label === 'string' ? found.label : value;
}
