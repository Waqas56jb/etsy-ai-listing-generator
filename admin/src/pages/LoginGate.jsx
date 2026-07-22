import { useState } from 'react'
import Logo from '../components/Logo.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { API_BASE } from '../config.js'

export default function LoginGate() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email.trim(), password)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="gate">
      <div className="gate-card">
        <Logo badge="ADMIN" />
        <h1>Admin sign in</h1>
        <p className="sub">Restricted area — POD Launch Pro staff only.</p>

        {error && <div className="form-error">{error}</div>}

        <form onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="ga-email">Email</label>
            <input
              type="email"
              id="ga-email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="ga-pass">Password</label>
            <input
              type="password"
              id="ga-pass"
              placeholder="••••••••"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <div className="hint">
              Your account must have <code className="mono">role = admin</code>, or its address
              must be listed in <code className="mono">ADMIN_EMAILS</code>.
            </div>
          </div>
          <button className="btn btn-magenta btn-block" type="submit" disabled={busy}>
            {busy ? (
              <>
                <span className="spinner" /> Signing in…
              </>
            ) : (
              'Sign in →'
            )}
          </button>
        </form>

        <div className="hint mt-4 text-center">API · {API_BASE}</div>
      </div>
    </div>
  )
}
