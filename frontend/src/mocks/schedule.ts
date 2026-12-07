/**
 * Mock of the backend's task schedule (rule R-M2). The real version lives in
 * the database; the UI never works this out itself (R-P5).
 */
import type { Json, StudyRow, TaskQuestionRow, TaskRow } from '@contract/database.types';
import { addDays, dateOf, maxDate, minDate } from '@/mocks/dates';

export interface Occurrence {
  task_id: string;
  /** task_responses.due_date for this period. */
  due_date: string;
  /** Last day the period is open. */
  period_end: string;
}

/** Tasks that count towards completion % (R-M1). */
export const countsTowardsProgress = (t: TaskRow) => t.counts_towards_progress && t.is_active && t.task_type !== 'onboarding';

/**
 * Every progress-counting occurrence for one enrolment, from the later of the
 * approval date and the study start, to the study end (R-M2).
 */
export function occurrencesFor(study: StudyRow, tasks: TaskRow[], approvedAt: string | null): Occurrence[] {
  if (!study.start_date || !study.end_date || !approvedAt) return [];
  const from = maxDate(dateOf(approvedAt), study.start_date);
  const out: Occurrence[] = [];

  for (const task of tasks.filter((t) => t.study_id === study.id && countsTowardsProgress(t))) {
    const start = task.opens_at ? maxDate(from, dateOf(task.opens_at)) : from;
    const end = task.closes_at ? minDate(study.end_date, dateOf(task.closes_at)) : study.end_date;
    if (start > end) continue;

    if (task.frequency === 'once') {
      out.push({ task_id: task.id, due_date: start, period_end: end });
      continue;
    }
    const step = task.frequency === 'daily' ? 1 : 7;
    for (let d = start; d <= end; d = addDays(d, step)) {
      out.push({ task_id: task.id, due_date: d, period_end: minDate(addDays(d, step - 1), end) });
    }
  }
  return out;
}

/** Small deterministic random number generator, so seeded data is the same every time. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isRecord(v: Json | null): v is { [key: string]: Json | undefined } {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Plausible answers (shape B) for seeded responses. */
export function sampleAnswers(questions: TaskQuestionRow[], rand: () => number): Json {
  const answers: { [id: string]: Json } = {};
  for (const q of questions) {
    const o = isRecord(q.options) ? q.options : {};
    const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
    switch (q.question_type) {
      case 'single_choice':
      case 'multi_choice': {
        const values = Array.isArray(o.choices)
          ? o.choices.flatMap((c) => (isRecord(c) && typeof c.value === 'string' ? [c.value] : []))
          : [];
        if (values.length === 0) break;
        answers[q.id] = q.question_type === 'single_choice' ? pick(values) : values.filter(() => rand() < 0.5);
        break;
      }
      case 'scale': {
        const min = typeof o.min === 'number' ? o.min : 1;
        const max = typeof o.max === 'number' ? o.max : 5;
        answers[q.id] = min + Math.floor(rand() * (max - min + 1));
        break;
      }
      case 'number': {
        const min = typeof o.min === 'number' ? o.min : 0;
        const max = typeof o.max === 'number' ? o.max : 100;
        // Keep big ranges (e.g. steps) realistic rather than uniform.
        const span = max - min > 1000 ? 9000 : max - min > 100 ? 40 : Math.min(max - min, 4);
        const base = max - min > 1000 ? 3000 : max - min > 100 ? 55 : Math.max(min, 5);
        answers[q.id] = Math.round(base + rand() * span);
        break;
      }
      case 'yes_no':
        answers[q.id] = rand() < 0.3;
        break;
      case 'short_text':
      case 'long_text':
        if (q.is_required || rand() < 0.3) answers[q.id] = pick(['Nothing to add.', 'Busy week at work.', 'Felt fine.']);
        break;
    }
  }
  return answers;
}
