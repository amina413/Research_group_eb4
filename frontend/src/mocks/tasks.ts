// Mock data MUST use exact contract field names and enum values.
// task_questions.options follow shape A in docs/04-data-contract.md §3.
import type { TaskQuestionRow, TaskRow } from '@contract/database.types';
import { mockTable } from '@/mocks/store';

const MOOD_STUDY = '11111111-1111-1111-1111-111111111111';
const STEPS_STUDY = '44444444-4444-4444-4444-444444444444';

const MOOD_ONBOARDING = 'b1111111-0000-0000-0000-000000000001';
const STEPS_ONBOARDING = 'b4444444-0000-0000-0000-000000000001';

export const MOOD_DAILY = 'b1111111-0000-0000-0000-000000000002';
export const MOOD_WEEKLY = 'b1111111-0000-0000-0000-000000000003';
export const MOOD_FINAL = 'b1111111-0000-0000-0000-000000000004';
export const STEPS_DAILY = 'b4444444-0000-0000-0000-000000000002';
export const STEPS_WEEKLY = 'b4444444-0000-0000-0000-000000000003';

function progressTask(t: Pick<TaskRow, 'id' | 'study_id' | 'title' | 'description' | 'task_type' | 'frequency'> & Partial<TaskRow>): TaskRow {
  return {
    counts_towards_progress: true,
    is_active: true,
    opens_at: null,
    closes_at: null,
    created_at: '2026-11-01T10:00:00Z',
    ...t,
  };
}

/** Exactly one `onboarding` task per study (contract §2.4). */
export const mockTasks: TaskRow[] = [
  {
    id: MOOD_ONBOARDING,
    study_id: MOOD_STUDY,
    title: 'Tell us about you',
    description: 'A few questions so the researcher can check you can take part.',
    task_type: 'onboarding',
    frequency: 'once',
    counts_towards_progress: false,
    is_active: true,
    opens_at: null,
    closes_at: null,
    created_at: '2026-11-15T10:00:00Z',
  },
  {
    id: STEPS_ONBOARDING,
    study_id: STEPS_STUDY,
    title: 'Tell us about you',
    description: null,
    task_type: 'onboarding',
    frequency: 'once',
    counts_towards_progress: false,
    is_active: true,
    opens_at: null,
    closes_at: null,
    created_at: '2026-11-02T10:00:00Z',
  },
  progressTask({ id: MOOD_DAILY, study_id: MOOD_STUDY, title: 'Daily check-in', description: 'How you slept and how you feel today. Takes about a minute.', task_type: 'daily_task', frequency: 'daily' }),
  progressTask({ id: MOOD_WEEKLY, study_id: MOOD_STUDY, title: 'Weekly wellbeing survey', description: 'A short look back at your week.', task_type: 'survey', frequency: 'weekly' }),
  progressTask({
    id: MOOD_FINAL,
    study_id: MOOD_STUDY,
    title: 'End-of-study questionnaire',
    description: 'Opens in the last week of the study.',
    task_type: 'questionnaire',
    frequency: 'once',
    opens_at: '2027-01-18T00:00:00Z',
  }),
  progressTask({ id: STEPS_DAILY, study_id: STEPS_STUDY, title: 'Daily steps log', description: "Today's step count and how focused you felt.", task_type: 'daily_task', frequency: 'daily' }),
  progressTask({ id: STEPS_WEEKLY, study_id: STEPS_STUDY, title: 'Weekly focus survey', description: null, task_type: 'survey', frequency: 'weekly' }),
];

const AGE_BANDS = {
  choices: [
    { value: '18_24', label: '18–24' },
    { value: '25_34', label: '25–34' },
    { value: '35_44', label: '35–44' },
    { value: '45_54', label: '45–54' },
    { value: '55_plus', label: '55 or over' },
  ],
};

const GENDERS = {
  choices: [
    { value: 'woman', label: 'Woman' },
    { value: 'man', label: 'Man' },
    { value: 'non_binary', label: 'Non-binary' },
    { value: 'self_describe', label: 'Prefer to self-describe' },
    { value: 'prefer_not_to_say', label: 'Prefer not to say' },
  ],
};

const LOCATIONS = {
  choices: [
    { value: 'north_east', label: 'North East England' },
    { value: 'north_west', label: 'North West England' },
    { value: 'yorkshire', label: 'Yorkshire and the Humber' },
    { value: 'midlands', label: 'Midlands' },
    { value: 'london_south', label: 'London and the South' },
    { value: 'scotland', label: 'Scotland' },
    { value: 'wales', label: 'Wales' },
    { value: 'northern_ireland', label: 'Northern Ireland' },
    { value: 'outside_uk', label: 'Outside the UK' },
  ],
};

/** The Daily Mood & Sleep onboarding uses every question_type, so the form can be checked end to end. */
export const mockTaskQuestions: TaskQuestionRow[] = [
  { id: 'c1000000-0000-0000-0000-000000000001', task_id: MOOD_ONBOARDING, position: 1, prompt: 'Age band', question_type: 'single_choice', options: AGE_BANDS, is_required: true },
  { id: 'c1000000-0000-0000-0000-000000000002', task_id: MOOD_ONBOARDING, position: 2, prompt: 'Gender', question_type: 'single_choice', options: GENDERS, is_required: true },
  { id: 'c1000000-0000-0000-0000-000000000003', task_id: MOOD_ONBOARDING, position: 3, prompt: 'Location', question_type: 'single_choice', options: LOCATIONS, is_required: true },
  { id: 'c1000000-0000-0000-0000-000000000004', task_id: MOOD_ONBOARDING, position: 4, prompt: 'Do you own a smartphone?', question_type: 'yes_no', options: null, is_required: true },
  {
    id: 'c1000000-0000-0000-0000-000000000005',
    task_id: MOOD_ONBOARDING,
    position: 5,
    prompt: 'Which wearables do you use?',
    question_type: 'multi_choice',
    options: {
      choices: [
        { value: 'smart_watch', label: 'Smart watch' },
        { value: 'fitness_band', label: 'Fitness band' },
        { value: 'smart_ring', label: 'Smart ring' },
      ],
    },
    is_required: false,
  },
  { id: 'c1000000-0000-0000-0000-000000000006', task_id: MOOD_ONBOARDING, position: 6, prompt: 'Average hours of sleep a night', question_type: 'number', options: { min: 0, max: 24, unit: 'hours' }, is_required: true },
  {
    id: 'c1000000-0000-0000-0000-000000000007',
    task_id: MOOD_ONBOARDING,
    position: 7,
    prompt: 'How stressed do you feel day to day?',
    question_type: 'scale',
    options: { min: 1, max: 5, min_label: 'Not at all', max_label: 'Extremely' },
    is_required: true,
  },
  { id: 'c1000000-0000-0000-0000-000000000008', task_id: MOOD_ONBOARDING, position: 8, prompt: 'Occupation', question_type: 'short_text', options: null, is_required: false },
  { id: 'c1000000-0000-0000-0000-000000000009', task_id: MOOD_ONBOARDING, position: 9, prompt: 'Anything else we should know?', question_type: 'long_text', options: null, is_required: false },

  { id: 'c4000000-0000-0000-0000-000000000001', task_id: STEPS_ONBOARDING, position: 1, prompt: 'Age band', question_type: 'single_choice', options: AGE_BANDS, is_required: true },
];

const q = (task_id: string, n: number, rest: Omit<TaskQuestionRow, 'id' | 'task_id' | 'position'>): TaskQuestionRow => ({
  id: `e${task_id.slice(1, 8)}-0000-0000-${task_id.slice(-4)}-${String(n).padStart(12, '0')}`,
  task_id,
  position: n,
  ...rest,
});

const AGREE_SCALE = { min: 1, max: 5, min_label: 'Strongly disagree', max_label: 'Strongly agree' };

mockTaskQuestions.push(
  q(MOOD_DAILY, 1, { prompt: 'Which device are you wearing today?', question_type: 'single_choice', options: { choices: [{ value: 'watch', label: 'Smart watch' }, { value: 'band', label: 'Fitness band' }, { value: 'none', label: 'Not wearing one' }] }, is_required: true }),
  q(MOOD_DAILY, 2, { prompt: 'Hours of sleep last night', question_type: 'number', options: { min: 0, max: 24, unit: 'hours' }, is_required: true }),
  q(MOOD_DAILY, 3, { prompt: 'Average heart rate today', question_type: 'number', options: { min: 30, max: 220, unit: 'bpm' }, is_required: false }),
  q(MOOD_DAILY, 4, { prompt: 'Steps today', question_type: 'number', options: { min: 0, max: 100000, unit: 'steps' }, is_required: true }),
  q(MOOD_DAILY, 5, { prompt: 'How is your mood today?', question_type: 'scale', options: { min: 1, max: 5, min_label: 'Very low', max_label: 'Very good' }, is_required: true }),
  q(MOOD_WEEKLY, 1, { prompt: 'I felt rested this week', question_type: 'scale', options: AGREE_SCALE, is_required: true }),
  q(MOOD_WEEKLY, 2, { prompt: 'Did anything unusual affect your sleep?', question_type: 'yes_no', options: null, is_required: true }),
  q(MOOD_WEEKLY, 3, { prompt: 'Tell us more', question_type: 'long_text', options: null, is_required: false }),
  q(MOOD_FINAL, 1, { prompt: 'How easy was it to take part?', question_type: 'scale', options: { min: 1, max: 5, min_label: 'Very hard', max_label: 'Very easy' }, is_required: true }),
  q(MOOD_FINAL, 2, { prompt: 'Any other feedback?', question_type: 'long_text', options: null, is_required: false }),
  q(STEPS_DAILY, 1, { prompt: 'Steps today', question_type: 'number', options: { min: 0, max: 100000, unit: 'steps' }, is_required: true }),
  q(STEPS_DAILY, 2, { prompt: 'How focused did you feel?', question_type: 'scale', options: { min: 1, max: 5, min_label: 'Not at all', max_label: 'Very' }, is_required: true }),
  q(STEPS_WEEKLY, 1, { prompt: 'I concentrated well this week', question_type: 'scale', options: AGREE_SCALE, is_required: true }),
);

/** Editable tasks + questions (researcher B5/B6). */
export const tasksTable = mockTable<TaskRow>('kv6014.mockTasks', () => structuredClone(mockTasks));
export const taskQuestionsTable = mockTable<TaskQuestionRow>('kv6014.mockTaskQuestions', () => structuredClone(mockTaskQuestions));
