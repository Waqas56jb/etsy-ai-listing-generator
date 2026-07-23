import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/auth/AuthLayout.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { apiPost } from '../lib/api.js'

export default function LoginPage() {
  const navigate = useNavigate()
  const toast = useToast()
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
      navigate('/dashboard')
    } catch (ex) {
      setError(ex.message)
    } finally {
      setBusy(false)
    }
  }

  const forgotPassword = async (e) => {
    e.preventDefault()
    if (!email.trim()) return setError('Enter your email above, then click “Forgot password”.')
    try {
      await apiPost('/api/auth/reset-password', { email: email.trim() })
      toast('If that email exists, a reset link has been sent.')
    } catch (ex) {
      toast(ex.message || 'Could not send the reset email')
    }
  }

  return (
    <AuthLayout
      quote='"I listed 40 new products in one afternoon. This tool paid for my membership in a week."'
      who="Hannah R., POD Launch Pro member"
      badge="MEMBERS-ONLY ACCESS · SYSTEME.IO CONNECTED"
    >
      <h1>Welcome back</h1>
      <p className="sub">Log in to generate your next listing.</p>

      {error && <div className="form-error">{error}</div>}

      <form onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="login-email">Email address</label>
          <input
            type="email"
            id="login-email"
            placeholder="you@example.com"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="login-pass">Password</label>
          <input
            type="password"
            id="login-pass"
            placeholder="••••••••"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="hint">
            <a href="#" className="text-magenta" onClick={forgotPassword}>
              Forgot password?
            </a>
          </div>
        </div>
        <button type="submit" className="btn btn-magenta btn-block" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in →'}
        </button>
      </form>

      <div className="auth-alt">
        New to POD Launch Pro? <Link to="/signup">Create an account</Link>
      </div>
    </AuthLayout>
  )
}
