import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import Sidebar from '../components/dashboard/Sidebar.jsx'
import GenerateTab from '../components/dashboard/GenerateTab.jsx'
import HistoryTab from '../components/dashboard/HistoryTab.jsx'
import AccountTab from '../components/dashboard/AccountTab.jsx'

import { useAuth } from '../context/AuthContext.jsx'
import { PLAN_META } from '../lib/listing.js'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [tab, setTab] = useState('generate')

  const plan = PLAN_META[user?.plan] || PLAN_META.lifetime

  const onLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="dash">
      <Sidebar tab={tab} onTab={setTab} user={user} onLogout={onLogout} />

      <main className="dash-main">
        {tab === 'generate' && <GenerateTab user={user} plan={plan} />}
        {tab === 'history' && <HistoryTab />}
        {tab === 'account' && <AccountTab user={user} plan={plan} />}
      </main>
    </div>
  )
}
