import Logo from '../Logo.jsx'
import { IconClose, IconHistory, IconLogout, IconSettings, IconSparkles } from '../icons.jsx'
import { PLAN_META } from '../../lib/listing.js'

const TABS = [
  { key: 'generate', label: 'Generate', icon: IconSparkles },
  { key: 'history', label: 'History', icon: IconHistory },
  { key: 'account', label: 'Account', icon: IconSettings },
]

export default function Sidebar({ tab, onTab, user, onLogout, open, onClose }) {
  const initial = (user?.name || 'M')[0].toUpperCase()
  const plan = PLAN_META[user?.plan] || PLAN_META.lifetime
  const planKey = user?.plan || 'lifetime'

  return (
    <aside className={`dash-side${open ? ' open' : ''}`}>
      <div className="side-brand">
        <Logo />
        <span className="side-tagline">AI listing studio</span>
        <button className="drawer-close" onClick={onClose} aria-label="Close menu">
          <IconClose />
        </button>
      </div>

      <div className="side-label">Menu</div>

      <nav className="dash-nav">
        {TABS.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.key}
              className={tab === t.key ? 'active' : ''}
              onClick={() => onTab(t.key)}
              aria-current={tab === t.key ? 'page' : undefined}
            >
              <span className="ic">
                <Icon />
              </span>
              <span className="lbl">{t.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="dash-user">
        <div className="avatar">{initial}</div>
        <div className="user-meta">
          <b>{user?.name || 'Member'}</b>
          <span className={`plan-tag ${planKey}`}>{plan.label.replace(' member', '')}</span>
        </div>
        <button className="logout-btn" onClick={onLogout} title="Log out" aria-label="Log out">
          <IconLogout />
        </button>
      </div>
    </aside>
  )
}
