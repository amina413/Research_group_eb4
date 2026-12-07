import { Link } from 'react-router-dom'
import { BRAND_NAME } from '@/lib/constants'
import { cn } from '@/lib/utils'

export interface NavItem {
  label: string
  to: string
}

interface TopNavProps {
  /** Links shown after the logo, e.g. "Home". */
  items: NavItem[]
  /** Links pinned to the right, e.g. "Account" or "Log in" / "Sign up". */
  actions?: NavItem[]
  /** Shows a "Sign out" button after the actions when set. */
  onSignOut?: () => void
  className?: string
}

/**
 * Header bar (06 §3): brand at left; links at right as Secondary buttons, with the
 * last action as the Primary button (e.g. "Sign up", "Home").
 */
export function TopNav({ items, actions = [], onSignOut, className }: TopNavProps) {
  const base =
    'inline-flex h-button items-center rounded-sm px-3 font-semibold whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-4'
  const secondary = cn(base, 'bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]')
  const primary = cn(base, 'bg-primary text-primary-foreground hover:bg-primary/90')
  const links = [...items, ...actions]

  return (
    <header className={cn('border-b border-border bg-card', className)}>
      <nav
        aria-label="Main"
        className="mx-auto flex h-nav max-w-content items-center gap-2 px-inset md:px-inset-lg"
      >
        <Link to="/" className="min-w-0 rounded-sm text-body leading-tight font-semibold text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-subsection">
          {BRAND_NAME}
        </Link>
        <ul className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          {links.map((item, i) => (
            <li key={item.label}>
              <Link to={item.to} className={i === links.length - 1 && !onSignOut ? primary : secondary}>
                {item.label}
              </Link>
            </li>
          ))}
          {onSignOut && (
            <li>
              <button type="button" onClick={onSignOut} className={primary}>
                Sign out
              </button>
            </li>
          )}
        </ul>
      </nav>
    </header>
  )
}
