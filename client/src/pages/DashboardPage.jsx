import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import Sidebar from '../components/dashboard/Sidebar.jsx'
import MobileTopBar from '../components/dashboard/MobileTopBar.jsx'
import GenerateTab from '../components/dashboard/GenerateTab.jsx'
import HistoryTab from '../components/dashboard/HistoryTab.jsx'
import AccountTab from '../components/dashboard/AccountTab.jsx'

import { useAuth } from '../context/AuthContext.jsx'
import { PLAN_META } from '../lib/listing.js'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [tab, setTab] = useState('generate')
  const [menuOpen, setMenuOpen] = useState(false)

  const plan = PLAN_META[user?.plan] || PLAN_META.lifetime

  const closeMenu = () => setMenuOpen(false)
  const selectTab = (t) => {
    setTab(t)
    closeMenu()
  }

  const onLogout = () => {
    logout()
    navigate('/')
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

  return (
    <div className={`dash${menuOpen ? ' drawer-open' : ''}`}>
      <MobileTopBar onMenu={() => setMenuOpen(true)} user={user} />

      {menuOpen && <div className="drawer-backdrop" onClick={closeMenu} />}

      <Sidebar
        tab={tab}
        onTab={selectTab}
        user={user}
        onLogout={onLogout}
        open={menuOpen}
        onClose={closeMenu}
      />

      <main className="dash-main">
        {tab === 'generate' && <GenerateTab user={user} plan={plan} />}
        {tab === 'history' && <HistoryTab />}
        {tab === 'account' && <AccountTab user={user} plan={plan} />}
      </main>
    </div>
  )
}
