import Logo from '../Logo.jsx'

const TABS = [
  { key: 'generate', label: '✨ Generate' },
  { key: 'history', label: '🗂️ History' },
  { key: 'account', label: '⚙️ Account' },
]

export default function Sidebar({ tab, onTab, user, onLogout }) {
  return (
    <aside className="dash-side">
      <Logo />
      <nav className="dash-nav">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={tab === t.key ? 'active' : ''}
            onClick={() => onTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <div className="dash-user">
        <div className="avatar">{(user?.name || 'M')[0].toUpperCase()}</div>
        <div>
          <b>{user?.name || 'Member'}</b>
          <button onClick={onLogout}>Log out</button>
        </div>
      </div>
    </aside>
  )
}
