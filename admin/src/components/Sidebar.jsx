import Logo from './Logo.jsx'

const TABS = [
  { key: 'overview', label: '📊 Overview' },
  { key: 'users', label: '👥 Users' },
  { key: 'workflow', label: '🧠 Workflow' },
  { key: 'webhooks', label: '🔔 Systeme.io log' },
  { key: 'settings', label: '⚙️ Settings' },
]

export default function Sidebar({ tab, onTab, admin, onLogout }) {
  return (
    <aside className="side">
      <Logo />
      <div className="role">Admin console</div>
      <nav className="nav">
        {TABS.map((t) => (
          <button key={t.key} className={tab === t.key ? 'active' : ''} onClick={() => onTab(t.key)}>
            {t.label}
          </button>
        ))}
      </nav>
      <div className="side-foot">
        <b className="block text-[.84rem] text-white">{admin?.name || admin?.email}</b>
        <button onClick={onLogout}>Sign out</button>
      </div>
    </aside>
  )
}
