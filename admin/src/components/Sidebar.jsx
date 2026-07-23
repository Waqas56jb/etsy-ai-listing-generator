import Logo from './Logo.jsx'
import {
  IconBell,
  IconClose,
  IconGrid,
  IconLogout,
  IconSliders,
  IconUsers,
  IconWorkflow,
} from './icons.jsx'

const TABS = [
  { key: 'overview', label: 'Overview', icon: IconGrid },
  { key: 'users', label: 'Users', icon: IconUsers },
  { key: 'workflow', label: 'Workflow', icon: IconWorkflow },
  { key: 'webhooks', label: 'Systeme.io log', icon: IconBell },
  { key: 'settings', label: 'Settings', icon: IconSliders },
]

export default function Sidebar({ tab, onTab, admin, onLogout, open, onClose }) {
  const name = admin?.name || admin?.email || 'Admin'
  const initial = name[0].toUpperCase()

  return (
    <aside className={`side${open ? ' open' : ''}`}>
      <div className="side-brand">
        <Logo badge="ADMIN" />
        <span className="side-tagline">Control console</span>
        <button className="drawer-close" onClick={onClose} aria-label="Close menu">
          <IconClose />
        </button>
      </div>

      <div className="side-label">Menu</div>

      <nav className="nav">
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

      <div className="side-foot">
        <div className="avatar">{initial}</div>
        <div className="user-meta">
          <b>{name}</b>
          <span className="plan-tag admin">Administrator</span>
        </div>
        <button className="logout-btn" onClick={onLogout} title="Sign out" aria-label="Sign out">
          <IconLogout />
        </button>
      </div>
    </aside>
  )
}
