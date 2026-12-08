import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ROUTES } from '@contract/routes'
import { findAccountByEmail, MOCK_DEV_PASSWORD, recoveringProfileId } from '@/mocks/accounts'
import { getMockUserId } from '@/mocks/session'
import { mockProfiles } from '@/mocks/profiles'
import { renderAt } from '@/test/renderRoute'

const EMAIL = mockProfiles.researcher.email

describe('password reset (A7)', () => {
  it('log-in links to "Forgot your password?"', async () => {
    const router = renderAt(ROUTES.login, 'signed_out')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('link', { name: 'Forgot your password?' }))
    expect(router.state.location.pathname).toBe(ROUTES.forgotPassword)
    expect(await screen.findByRole('heading', { name: 'Reset your password' })).toBeInTheDocument()
  })

  it('validates the email and gives the same answer whether or not an account exists', async () => {
    renderAt(ROUTES.forgotPassword, 'signed_out')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Send reset link' }))
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Enter your email address')

    await user.type(screen.getByLabelText('Email'), 'nobody@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(await screen.findByText('Check your email')).toBeInTheDocument()
    expect(screen.getByText(/If there's an account for nobody@example.com/)).toBeInTheDocument()
    expect(recoveringProfileId()).toBeNull()
  })

  it('sets a new password from the link, signs in and opens the right area', async () => {
    renderAt(ROUTES.forgotPassword, 'signed_out')
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Email'), EMAIL)
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))
    await user.click(await screen.findByRole('link', { name: 'Open the reset link' }))

    expect(await screen.findByRole('heading', { name: 'Choose a new password' })).toBeInTheDocument()
    const password = await screen.findByLabelText('New password (at least 8 characters)')
    await user.type(password, 'short')
    await user.type(screen.getByLabelText('Confirm new password'), 'different')
    await user.click(screen.getByRole('button', { name: 'Save new password' }))
    expect(password).toHaveAccessibleDescription('Password must be at least 8 characters')
    expect(screen.getByLabelText('Confirm new password')).toHaveAccessibleDescription('Passwords do not match')

    await user.clear(password)
    await user.type(password, 'new-secret-1')
    await user.clear(screen.getByLabelText('Confirm new password'))
    await user.type(screen.getByLabelText('Confirm new password'), 'new-secret-1')
    await user.click(screen.getByRole('button', { name: 'Save new password' }))

    expect(await screen.findByRole('heading', { name: 'My studies' })).toBeInTheDocument()
    expect(getMockUserId()).toBe(mockProfiles.researcher.id)
    expect(findAccountByEmail(EMAIL)?.password).toBe('new-secret-1')
    expect(recoveringProfileId()).toBeNull() // the link works once
  })

  it('a used or missing link offers a new one', async () => {
    renderAt(ROUTES.resetPassword, 'signed_out')
    expect(await screen.findByText('This reset link has expired or has already been used.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Send a new link' })).toHaveAttribute('href', ROUTES.forgotPassword)
    expect(screen.queryByLabelText(/New password/)).not.toBeInTheDocument()
  })

  it('the old password stops working after a reset', async () => {
    renderAt(ROUTES.forgotPassword, 'signed_out')
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Email'), EMAIL)
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))
    await user.click(await screen.findByRole('link', { name: 'Open the reset link' }))
    await user.type(await screen.findByLabelText('New password (at least 8 characters)'), 'another-pass')
    await user.type(screen.getByLabelText('Confirm new password'), 'another-pass')
    await user.click(screen.getByRole('button', { name: 'Save new password' }))
    await waitFor(() => expect(findAccountByEmail(EMAIL)?.password).toBe('another-pass'))
    expect(findAccountByEmail(EMAIL)?.password).not.toBe(MOCK_DEV_PASSWORD)
  })
})
