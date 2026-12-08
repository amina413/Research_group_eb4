import { screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@contract/routes'
import { setMockEnrolmentStatus } from '@/mocks/enrolments'
import { mockProfiles } from '@/mocks/profiles'
import { setMockSession } from '@/mocks/session'
import { taskQuestionsTable, tasksTable } from '@/mocks/tasks'
import { renderAt } from '@/test/renderRoute'

const MOOD = '11111111-1111-1111-1111-111111111111'
const MOOD_ONBOARDING = 'b1111111-0000-0000-0000-000000000001'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-07T10:00:00Z'))
})
afterEach(() => vi.useRealTimers())

async function choose(user: UserEvent, comboboxName: string, optionName: string) {
  await user.click(screen.getByRole('combobox', { name: comboboxName }))
  await user.click(await screen.findByRole('option', { name: optionName }))
}

const questionsOf = (taskId: string) => taskQuestionsTable.all().filter((q) => q.task_id === taskId).sort((a, b) => a.position - b.position)

describe('tasks /researcher/studies/:studyId/tasks (B5, B6)', () => {
  it('lists the onboarding questionnaire and every task', async () => {
    renderAt(ROUTES.researcherStudyTasks(MOOD), 'researcher')
    expect(await screen.findByRole('heading', { name: 'Onboarding questionnaire' })).toBeInTheDocument()

    const onboarding = screen.getByRole('heading', { name: 'Tell us about you' }).closest('div') as HTMLElement
    expect(within(onboarding).getByText('9 questions')).toBeInTheDocument()
    const daily = screen.getByRole('heading', { name: 'Daily check-in' }).closest('div') as HTMLElement
    expect(within(daily).getByText('5 questions · Every day')).toBeInTheDocument()
    expect(within(daily).getByText('Counts towards progress')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Weekly wellbeing survey' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'End-of-study questionnaire' })).toBeInTheDocument()
  })

  it('validates a new task', async () => {
    renderAt(ROUTES.researcherStudyTasks(MOOD), 'researcher')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Add a task' }))
    expect(screen.getByRole('heading', { name: 'New task' })).toBeInTheDocument()
    expect(screen.getByText(/This study is live/)).toBeInTheDocument()

    await choose(user, 'Answer type', 'Single choice (dropdown)')
    await user.type(screen.getByLabelText('Answers (one per line)'), 'Only one')
    await user.click(screen.getByRole('button', { name: 'Save task' }))

    expect(await screen.findByText('3 things to fix before submission')).toBeInTheDocument()
    expect(screen.getByLabelText('Task title')).toHaveAccessibleDescription('Enter a task title')
    expect(screen.getByLabelText('Question')).toHaveAccessibleDescription('Enter the question')
    expect(screen.getByLabelText('Answers (one per line)')).toHaveAccessibleDescription('Add at least two answers, one per line')
  })

  it('creates a daily task with choice and scale questions (shape A), and participants see it today', async () => {
    renderAt(ROUTES.researcherStudyTasks(MOOD), 'researcher')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Add a task' }))

    await user.type(screen.getByLabelText('Task title'), 'Evening reflection')
    await user.type(screen.getByLabelText('Question'), 'Did you exercise today?')
    await choose(user, 'Answer type', 'Single choice (dropdown)')
    await user.type(screen.getByLabelText('Answers (one per line)'), 'Yes, a lot{enter}A little{enter}Not at all')

    await user.click(screen.getByRole('button', { name: 'Add question' }))
    const second = screen.getByRole('heading', { name: 'Question 2' }).closest('li') as HTMLElement
    await user.type(within(second).getByLabelText('Question'), 'How tired are you?')
    await user.click(within(second).getByRole('combobox', { name: 'Answer type' }))
    await user.click(await screen.findByRole('option', { name: 'Scale (e.g. 1–5)' }))
    await user.type(within(second).getByLabelText('Label for lowest (optional)'), 'Not tired')
    await user.click(screen.getByRole('button', { name: 'Save task' }))

    expect(await screen.findByText('Saved "Evening reflection".')).toBeInTheDocument()
    const task = tasksTable.all().find((t) => t.title === 'Evening reflection')
    expect(task).toMatchObject({ study_id: MOOD, task_type: 'daily_task', frequency: 'daily', counts_towards_progress: true, is_active: true })
    const [q1, q2] = questionsOf(task?.id ?? '')
    expect(q1).toMatchObject({
      position: 1,
      question_type: 'single_choice',
      options: { choices: [{ value: 'yes_a_lot', label: 'Yes, a lot' }, { value: 'a_little', label: 'A little' }, { value: 'not_at_all', label: 'Not at all' }] },
    })
    expect(q2).toMatchObject({ position: 2, question_type: 'scale', options: { min: 1, max: 5, min_label: 'Not tired' } })

    // A participant in the study now has it in today's tasks (B6 → D1)
    setMockEnrolmentStatus(mockProfiles.participant.id, MOOD, 'approved', { withProgress: true })
    setMockSession('participant')
    renderAt(ROUTES.participant, 'participant')
    expect(await screen.findAllByRole('link', { name: 'Start Evening reflection' })).not.toHaveLength(0)
  })

  it('edits the onboarding questionnaire: fixed type, add and reorder questions (B5)', async () => {
    renderAt(ROUTES.researcherStudyTasks(MOOD), 'researcher')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Edit Tell us about you' }))

    expect(screen.queryByRole('combobox', { name: 'Type' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Counts towards completion %')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add question' }))
    const last = screen.getByRole('heading', { name: 'Question 10' }).closest('li') as HTMLElement
    await user.type(within(last).getByLabelText('Question'), 'Do you work night shifts?')
    await user.click(within(last).getByRole('combobox', { name: 'Answer type' }))
    await user.click(await screen.findByRole('option', { name: 'Yes / No' }))
    await user.click(screen.getByRole('button', { name: 'Move question 10 up' }))
    await user.click(screen.getByRole('button', { name: 'Remove question 1' }))
    await user.click(screen.getByRole('button', { name: 'Save task' }))

    expect(await screen.findByText('Saved "Tell us about you".')).toBeInTheDocument()
    const questions = questionsOf(MOOD_ONBOARDING)
    expect(questions).toHaveLength(9)
    expect(questions[0].prompt).toBe('Gender') // "Age band" removed
    expect(questions[7]).toMatchObject({ prompt: 'Do you work night shifts?', question_type: 'yes_no', position: 8 })
    expect(questions[8].prompt).toBe('Anything else we should know?')
    expect(tasksTable.all().find((t) => t.id === MOOD_ONBOARDING)).toMatchObject({ task_type: 'onboarding', counts_towards_progress: false })
  })

  it('keeps existing answer values when choices are edited, so old answers still read correctly', async () => {
    renderAt(ROUTES.researcherStudyTasks(MOOD), 'researcher')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Edit Tell us about you' }))

    // Location's stored values aren't slugs of their labels (e.g. north_east ≠ north_east_england)
    const location = screen.getAllByLabelText('Answers (one per line)')[2]
    await user.type(location, '{enter}Channel Islands')
    await user.click(screen.getByRole('button', { name: 'Save task' }))
    await screen.findByText('Saved "Tell us about you".')

    const options = questionsOf(MOOD_ONBOARDING)[2].options as { choices: { value: string; label: string }[] }
    expect(options.choices.find((c) => c.label === 'North East England')?.value).toBe('north_east')
    expect(options.choices.find((c) => c.label === 'London and the South')?.value).toBe('london_south')
    expect(options.choices.at(-1)).toEqual({ value: 'channel_islands', label: 'Channel Islands' })
  })
})
