import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/auth/AuthLayout.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

export default function LoginPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await login(email.trim(), password)
      navigate('/dashboard')
    } catch (ex) {
      setError(ex.message)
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
            <a
              href="#"
              className="text-magenta"
              onClick={(e) => {
                e.preventDefault()
                toast('Password reset link sent (demo)')
              }}
            >
              Forgot password?
            </a>
          </div>
        </div>
        <button type="submit" className="btn btn-magenta btn-block">
          Log in →
        </button>
      </form>

      <div className="auth-alt">
        New to POD Launch Pro? <Link to="/signup">Create an account</Link>
      </div>
      <div className="auth-alt mt-[14px] text-[.76rem] text-slate-dim">
        Demo: any email + any password works
      </div>
    </AuthLayout>
  )
}
