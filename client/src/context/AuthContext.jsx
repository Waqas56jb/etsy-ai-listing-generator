import { createContext, useCallback, useContext, useState } from 'react'
import { apiPost } from '../lib/api.js'
import { store } from '../lib/storage.js'

const AuthContext = createContext(null)

function readUser() {
  try {
    const raw = store.get('lp_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)

  const persist = useCallback((data) => {
    if (data?.token) store.set('lp_token', data.token)
    const u = data?.user || null
    if (u) {
      store.set('lp_user', JSON.stringify(u))
      setUser(u)
    }
    return u
  }, [])

  const login = useCallback(
    async (email, password) => {
      const data = await apiPost('/api/auth/login', { email, password })
      return persist(data)
    },
    [persist],
  )

  const signup = useCallback(
    async (name, email, password, plan) => {
      // create the account, then log in to obtain a session token. A brand-new
      // account is inactive until Systeme.io confirms payment, so the dashboard
      // shows an "activate" state until the webhook grants access.
      await apiPost('/api/auth/signup', { name, email, password, plan })
      return login(email, password)
    },
    [login],
  )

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
