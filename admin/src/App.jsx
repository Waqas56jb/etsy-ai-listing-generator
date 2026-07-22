import { useState } from 'react'

import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'

import Sidebar from './components/Sidebar.jsx'
import LoginGate from './pages/LoginGate.jsx'
import OverviewTab from './pages/OverviewTab.jsx'
import UsersTab from './pages/UsersTab.jsx'
import WorkflowTab from './pages/WorkflowTab.jsx'
import WebhooksTab from './pages/WebhooksTab.jsx'
import SettingsTab from './pages/SettingsTab.jsx'

function Console() {
  const { admin, checking, logout } = useAuth()
  const [tab, setTab] = useState('overview')

  if (checking)
    return (
      <div className="gate">
        <div className="empty">
          <span className="spinner" /> Restoring your session…
        </div>
      </div>
    )

  if (!admin) return <LoginGate />

  return (
    <div className="shell">
      <Sidebar tab={tab} onTab={setTab} admin={admin} onLogout={logout} />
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
