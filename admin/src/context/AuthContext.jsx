import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { adminApi } from '../lib/api.js'
import { store } from '../lib/storage.js'

const AuthContext = createContext(null)

function readAdmin() {
  try {
    const raw = store.get('lp_admin_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(readAdmin)
  const [checking, setChecking] = useState(Boolean(readAdmin()))

  /* a stored session is only trusted after the API confirms it is still
     valid AND still carries admin rights */
  useEffect(() => {
    if (!admin) return
    let cancelled = false
    adminApi
      .stats()
      .then(() => !cancelled && setChecking(false))
      .catch(() => {
        if (cancelled) return
        store.del('lp_admin_user')
        store.del('lp_admin_token')
        setAdmin(null)
        setChecking(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const login = useCallback(async (email, password) => {
    const data = await adminApi.login(email, password)
    if (!data?.token) throw new Error('The API did not return a session token.')
    store.set('lp_admin_token', data.token)

    // the login route is shared with members — prove admin rights before
    // showing the console, so a member token cannot open it
    try {
      await adminApi.stats()
    } catch (err) {
      store.del('lp_admin_token')
      throw new Error(
        err.status === 403
          ? 'That account is not an administrator.'
          : err.message,
      )
    }

    const user = { email, name: data.user?.name || email }
    store.set('lp_admin_user', JSON.stringify(user))
    setAdmin(user)
    setChecking(false)
    return user
  }, [])

  const logout = useCallback(() => {
    store.del('lp_admin_user')
    store.del('lp_admin_token')
    setAdmin(null)
  }, [])

  return (
    <AuthContext.Provider value={{ admin, checking, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
