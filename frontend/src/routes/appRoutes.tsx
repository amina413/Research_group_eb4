/**
 * App route tree (A3). Every path comes from ROUTES (data contract §7);
 * paths with params reuse the ROUTES function, e.g. ROUTES.join(':code') = '/join/:code'.
 */
import type { RouteObject } from 'react-router-dom'
import { ROUTES } from '@contract/routes'
import { AppShell } from '@/app/AppShell'
import {
  SettingsPage, AdminOverviewPage, AdminUsersPage, OnboardingPage, ParticipantDashboardPage, ParticipantPendingPage, ParticipantRewardsPage, ParticipantTaskPage, JoinPage, ForgotPasswordPage, ResetPasswordPage, RegisterPage, NewStudyPage, ResearcherStudiesPage, StudyOverviewPage, StudyParticipantsPage, StudyRewardsPage, StudyTasksPage,
} from '@/routes/lazyPages'
import { RedirectIfSignedIn, RequireApprovedEnrolment, RequirePendingEnrolment, RequireRole } from '@/features/auth/guards'
import NotFoundPage from '@/pages/NotFoundPage'
import HomePage from '@/pages/public/HomePage'
import LoginPage from '@/pages/public/LoginPage'

export const appRoutes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      // Public
      { path: ROUTES.home, element: <HomePage /> },
      { path: ROUTES.join(':code'), element: <JoinPage /> },
      {
        element: <RedirectIfSignedIn />,
        children: [
          { path: ROUTES.login, element: <LoginPage /> },
          { path: ROUTES.register, element: <RegisterPage /> },
          { path: ROUTES.forgotPassword, element: <ForgotPasswordPage /> },
        ],
      },
      // Not behind RedirectIfSignedIn: Supabase signs the user in from the reset link.
      { path: ROUTES.resetPassword, element: <ResetPasswordPage /> },

      // Participant
      {
        element: <RequireRole roles={['participant']} />,
        children: [
          { path: ROUTES.onboarding(':studyId'), element: <OnboardingPage /> },
          {
            // R-R5: waiting for approval → kept on the pending screen
            element: <RequireApprovedEnrolment />,
            children: [
              { path: ROUTES.participant, element: <ParticipantDashboardPage /> },
              { path: ROUTES.participantTask(':taskId'), element: <ParticipantTaskPage /> },
              { path: ROUTES.participantRewards, element: <ParticipantRewardsPage /> },
            ],
          },
          {
            element: <RequirePendingEnrolment />,
            children: [{ path: ROUTES.participantPending, element: <ParticipantPendingPage /> }],
          },
        ],
      },

      // Researcher
      {
        element: <RequireRole roles={['researcher']} />,
        children: [
          { path: ROUTES.researcher, element: <ResearcherStudiesPage /> },
          { path: ROUTES.researcherNewStudy, element: <NewStudyPage /> },
          { path: ROUTES.researcherStudy(':studyId'), element: <StudyOverviewPage /> },
          { path: ROUTES.researcherStudyTasks(':studyId'), element: <StudyTasksPage /> },
          { path: ROUTES.researcherStudyParticipants(':studyId'), element: <StudyParticipantsPage /> },
          { path: ROUTES.researcherStudyRewards(':studyId'), element: <StudyRewardsPage /> },
        ],
      },

      // Admin (oversight E1–E3 lives inside /admin, not in other areas)
      {
        element: <RequireRole roles={['admin']} />,
        children: [
          { path: ROUTES.admin, element: <AdminOverviewPage /> },
          { path: ROUTES.adminUsers, element: <AdminUsersPage /> },
        ],
      },

      // Any signed-in user
      {
        element: <RequireRole />,
        children: [{ path: ROUTES.settings, element: <SettingsPage /> }],
      },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
