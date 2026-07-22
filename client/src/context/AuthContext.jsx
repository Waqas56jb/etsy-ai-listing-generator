import { createContext, useCallback, useContext, useState } from 'react'
import { apiPost } from '../lib/api.js'
import { store } from '../lib/storage.js'

const AuthContext = createContext(null)

function readUser() {
  try {
    const raw = store.get('lp_user')
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)

  const login = useCallback(async (email, password) => {
    const data = await apiPost('/api/auth/login', { email, password })
    const u = data?.user || {
      name: email.split('@')[0].replace(/^\w/, (c) => c.toUpperCase()),
      email,
      plan: 'lifetime',
      since: 'March 2026',
    }
    if (data?.token) store.set('lp_token', data.token)
    store.set('lp_user', JSON.stringify(u))
    setUser(u)
    return u
  }, [])

  const signup = useCallback(async (name, email, password, plan) => {
    const data = await apiPost('/api/auth/signup', { name, email, password, plan })
    const u = data?.user || { name, email, plan, since: 'July 2026' }
    if (data?.token) store.set('lp_token', data.token)
    store.set('lp_user', JSON.stringify(u))
    setUser(u)
    return u
  }, [])

  const logout = useCallback(() => {
    store.del('lp_user')
    store.del('lp_token')
    setUser(null)
  }, [])

  const updateUser = useCallback((patch) => {
    setUser((prev) => {
      const next = { ...prev, ...patch }
      store.set('lp_user', JSON.stringify(next))
      return next
    })
  }, [])

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
