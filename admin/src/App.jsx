import { useEffect, useState } from 'react'

import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'

import Sidebar from './components/Sidebar.jsx'
import Logo from './components/Logo.jsx'
import { IconMenu } from './components/icons.jsx'
import LoginGate from './pages/LoginGate.jsx'
import OverviewTab from './pages/OverviewTab.jsx'
import UsersTab from './pages/UsersTab.jsx'
import WorkflowTab from './pages/WorkflowTab.jsx'
import WebhooksTab from './pages/WebhooksTab.jsx'
import SettingsTab from './pages/SettingsTab.jsx'

function Console() {
  const { admin, checking, logout } = useAuth()
  const [tab, setTab] = useState('overview')
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)
  const selectTab = (t) => {
    setTab(t)
    closeMenu()
  }

  /* lock background scroll + close on Escape while the drawer is open */
  useEffect(() => {
    document.documentElement.classList.toggle('drawer-locked', menuOpen)
    if (!menuOpen) return
    const onKey = (e) => e.key === 'Escape' && closeMenu()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.documentElement.classList.remove('drawer-locked')
    }
  }, [menuOpen])

  if (checking)
    return (
      <div className="gate">
        <div className="empty">
          <span className="spinner" /> Restoring your session…
        </div>
      </div>
    )

  if (!admin) return <LoginGate />

  const initial = (admin.name || admin.email || 'A')[0].toUpperCase()

  return (
    <div className={`shell${menuOpen ? ' drawer-open' : ''}`}>
      <header className="mobile-topbar">
        <button className="hamburger" onClick={() => setMenuOpen(true)} aria-label="Open menu">
          <IconMenu />
        </button>
        <Logo badge="ADMIN" />
        <div className="topbar-avatar">{initial}</div>
      </header>

      {menuOpen && <div className="drawer-backdrop" onClick={closeMenu} />}

      <Sidebar
        tab={tab}
        onTab={selectTab}
        admin={admin}
        onLogout={logout}
        open={menuOpen}
        onClose={closeMenu}
      />

      <main className="main">
        {tab === 'overview' && <OverviewTab />}
        {tab === 'users' && <UsersTab />}
        {tab === 'workflow' && <WorkflowTab />}
        {tab === 'webhooks' && <WebhooksTab />}
        {tab === 'settings' && <SettingsTab />}
      </main>
    </div>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Console />
      </AuthProvider>
    </ToastProvider>
  )
}
