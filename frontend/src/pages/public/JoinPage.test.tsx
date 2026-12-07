import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ROUTES } from '@contract/routes'
import { renderAt } from '@/test/renderRoute'

const joinLink = () => screen.queryByRole('link', { name: 'Join this study' })

describe('study landing page /join/:code (C1, C2)', () => {
  describe('recruiting study (C1)', () => {
    it('shows the study and a join link to /register that keeps ?code=', async () => {
      renderAt(ROUTES.join('LIBPOST1'), 'signed_out')

      expect(await screen.findByRole('heading', { level: 1, name: 'Daily Mood & Sleep Study' })).toBeInTheDocument()
      expect(screen.getByText('A 12-week study on how sleep affects day-to-day emotions.')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'What taking part means' })).toBeInTheDocument()
      expect(screen.getByText('32 places left')).toBeInTheDocument()
      expect(joinLink()).toHaveAttribute('href', `${ROUTES.register}?code=LIBPOST1`)
    })

    it('following the join link opens sign up with the code kept', async () => {
      const router = renderAt(ROUTES.join('LIBPOST1'), 'signed_out')
      ;(await screen.findByRole('link', { name: 'Join this study' })).click()

      expect(await screen.findByRole('heading', { level: 1, name: 'Create your participant account' })).toBeInTheDocument()
      expect(router.state.location.pathname).toBe(ROUTES.register)
      expect(router.state.location.search).toBe('?code=LIBPOST1')
    })

    it.each(['researcher', 'admin'] as const)('a signed-in %s sees "This page is for participants"', async (session) => {
      renderAt(ROUTES.join('LIBPOST1'), session)
      const card = await screen.findByRole('complementary', { name: 'Join this study' })
      expect(await within(card).findByText('This page is for participants.')).toBeInTheDocument()
      expect(joinLink()).not.toBeInTheDocument()
    })

    it('a signed-in participant gets a join link straight to onboarding (C3)', async () => {
      renderAt(ROUTES.join('LIBPOST1'), 'participant')
      expect(await screen.findByRole('link', { name: 'Join this study' })).toHaveAttribute(
        'href',
        ROUTES.onboarding('11111111-1111-1111-1111-111111111111'),
      )
    })
  })

  describe('full study (C2, rule R-R2)', () => {
    it('shows "study full", no join link and a way home', async () => {
      renderAt(ROUTES.join('GYMFULL1'), 'signed_out')

      expect(await screen.findByRole('heading', { level: 1, name: 'Step Count & Focus Study' })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'This study is full' })).toBeInTheDocument()
      expect(screen.queryByText(/places? left/)).not.toBeInTheDocument()
      expect(joinLink()).not.toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', ROUTES.home)
    })
  })

  describe('unknown code', () => {
    it('shows a friendly not-found state', async () => {
      renderAt(ROUTES.join('NOPE0000'), 'signed_out')

      expect(await screen.findByRole('heading', { level: 1, name: "We couldn't find that study" })).toBeInTheDocument()
      expect(joinLink()).not.toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Back to home' })).toBeInTheDocument()
    })
  })

  describe('other statuses', () => {
    it('a completed study shows "no longer accepting participants"', async () => {
      renderAt(ROUTES.join('MORNING1'), 'signed_out')
      expect(
        await screen.findByRole('heading', { name: 'This study is no longer accepting participants' }),
      ).toBeInTheDocument()
      expect(joinLink()).not.toBeInTheDocument()
    })

    it('a draft study is treated as not found', async () => {
      renderAt(ROUTES.join('HYDRATE1'), 'signed_out')
      expect(await screen.findByRole('heading', { level: 1, name: "We couldn't find that study" })).toBeInTheDocument()
      expect(screen.queryByText('Hydration Diary (draft)')).not.toBeInTheDocument()
    })
  })

  describe('study details from the researcher (contract 2026-12-07)', () => {
    it('shows who runs it, the maximum reward and a public contact, but no account data (R-X5)', async () => {
      renderAt(ROUTES.join('LIBPOST1'), 'signed_out')
      expect(await screen.findByText('Run by Dr Rae Researcher, School of Psychology')).toBeInTheDocument()
      // £20 + 7 × £5 + £10, worked out by get_study_by_source_code
      expect(screen.getByText('Earn up to £65')).toBeInTheDocument()
      expect(screen.getByText('and keep the device if you finish')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'mood.study@example.ac.uk' })).toHaveAttribute('href', 'mailto:mood.study@example.ac.uk')
      expect(screen.queryByText(/researcher@example\.com/)).not.toBeInTheDocument()
    })

    it('a full study says when recruitment closed and how to get in touch', async () => {
      renderAt(ROUTES.join('GYMFULL1'), 'signed_out')
      expect(await screen.findByText("It reached its target number of participants on 10 Nov 2026, so it isn't taking new sign-ups.")).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'steps.study@example.ac.uk' })).toBeInTheDocument()
    })

    it('a completed study shows its closing date', async () => {
      renderAt(ROUTES.join('MORNING1'), 'signed_out')
      expect(await screen.findByText('Recruitment for this study closed on 28 Aug 2026.')).toBeInTheDocument()
    })
  })
})
