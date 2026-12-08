/**
 * Pages loaded on first visit (code splitting), so e.g. a participant never
 * downloads the researcher pages. Home, log-in and not-found stay in the main bundle.
 */
import { lazy } from 'react'

export const SettingsPage = lazy(() => import('@/pages/account/SettingsPage'))
export const AdminOverviewPage = lazy(() => import('@/pages/admin/AdminOverviewPage'))
export const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage'))
export const OnboardingPage = lazy(() => import('@/pages/participant/OnboardingPage'))
export const ParticipantDashboardPage = lazy(() => import('@/pages/participant/ParticipantDashboardPage'))
export const ParticipantPendingPage = lazy(() => import('@/pages/participant/ParticipantPendingPage'))
export const ParticipantRewardsPage = lazy(() => import('@/pages/participant/ParticipantRewardsPage'))
export const ParticipantTaskPage = lazy(() => import('@/pages/participant/ParticipantTaskPage'))
export const JoinPage = lazy(() => import('@/pages/public/JoinPage'))
export const ForgotPasswordPage = lazy(() => import('@/pages/public/ForgotPasswordPage'))
export const ResetPasswordPage = lazy(() => import('@/pages/public/ResetPasswordPage'))
export const RegisterPage = lazy(() => import('@/pages/public/RegisterPage'))
export const NewStudyPage = lazy(() => import('@/pages/researcher/NewStudyPage'))
export const ResearcherStudiesPage = lazy(() => import('@/pages/researcher/ResearcherStudiesPage'))
export const StudyOverviewPage = lazy(() => import('@/pages/researcher/StudyOverviewPage'))
export const StudyParticipantsPage = lazy(() => import('@/pages/researcher/StudyParticipantsPage'))
export const StudyRewardsPage = lazy(() => import('@/pages/researcher/StudyRewardsPage'))
export const StudyTasksPage = lazy(() => import('@/pages/researcher/StudyTasksPage'))
