import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/auth/AuthLayout.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

export default function SignupPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { signup } = useAuth()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [plan, setPlan] = useState('lifetime')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signup(name.trim(), email.trim(), password, plan)
      toast('Account created — complete checkout on Systeme.io to activate.')
      navigate('/dashboard')
    } catch (ex) {
      setError(ex.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      quote='"Professional listings, correct grammar, proper keywords — every single time."'
      who="Elif K., POD Launch Pro member"
      badge="7-DAY LISTING HISTORY · IMAGES AUTO-DELETED"
    >
      <h1>Create your account</h1>
      <p className="sub">Pick a plan — access activates instantly after checkout.</p>

      {error && <div className="form-error">{error}</div>}

      <form onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="su-name">Full name</label>
          <input
            type="text"
            id="su-name"
            placeholder="Jane Seller"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="su-email">Email address</label>
          <input
            type="email"
            id="su-email"
            placeholder="you@example.com"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="su-pass">Password</label>
          <input
            type="password"
            id="su-pass"
            placeholder="Minimum 8 characters"
            minLength={8}
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="hint">At least 8 characters.</div>
        </div>
        <div className="field">
          <label htmlFor="su-plan">Membership plan</label>
          <select id="su-plan" value={plan} onChange={(e) => setPlan(e.target.value)}>
            <option value="monthly">Monthly — $19/month · 50 listings</option>
            <option value="annual">Annual — $149/year · 100 listings/mo</option>
            <option value="lifetime">Lifetime — $299 once · Unlimited</option>
          </select>
        </div>
        <button type="submit" className="btn btn-magenta btn-block" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account →'}
        </button>
      </form>

      <div className="auth-alt">
        Already a member? <Link to="/login">Log in</Link>
      </div>
    </AuthLayout>
  )
}
