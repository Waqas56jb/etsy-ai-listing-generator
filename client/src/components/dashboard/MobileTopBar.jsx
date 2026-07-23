import Logo from '../Logo.jsx'
import { IconMenu } from '../icons.jsx'

/**
 * Shown only ≤1020px. A slim sticky bar with the hamburger that opens the
 * left drawer, the brand, and the member's avatar. Hidden on desktop, where
 * the full rail is always visible.
 */
export default function MobileTopBar({ onMenu, user }) {
  const initial = (user?.name || 'M')[0].toUpperCase()
  return (
    <header className="mobile-topbar">
      <button className="hamburger" onClick={onMenu} aria-label="Open menu">
        <IconMenu />
      </button>
      <Logo />
      <div className="topbar-avatar">{initial}</div>
    </header>
  )
}
