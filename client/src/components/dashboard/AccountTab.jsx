import { useState } from 'react'
import { useToast } from '../../context/ToastContext.jsx'
import { useListings } from '../../context/ListingsContext.jsx'
import { apiPost } from '../../lib/api.js'

const STATUS_LABEL = {
  active: { text: '● Active', cls: 'text-ok', note: 'synced with Systeme.io' },
  grace: { text: '● Grace period', cls: 'text-amber', note: 'payment retry in progress' },
  pending_payment: { text: '● Pending', cls: 'text-muted', note: 'complete checkout to activate' },
  inactive: { text: '● Inactive', cls: 'text-danger', note: 'renew on Systeme.io to restore access' },
  blocked: { text: '● Blocked', cls: 'text-danger', note: 'contact support' },
}

export default function AccountTab({ user, plan }) {
  const toast = useToast()
  const { usage } = useListings()
  const [name, setName] = useState(user?.name || '')
  const [busy, setBusy] = useState(false)

  const status = STATUS_LABEL[user?.status] || STATUS_LABEL.active
  const limitText = usage.limit == null ? 'unlimited listings' : `${usage.limit} listings / month`

  const sendReset = async () => {
    setBusy(true)
    try {
      await apiPost('/api/auth/reset-password', { email: user?.email })
      toast('If that email exists, a reset link has been sent.')
    } catch (e) {
      toast(e.message || 'Could not send the reset email')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="dash-head">
        <div>
          <h1>Account</h1>
          <p>Your membership is managed automatically through Systeme.io.</p>
        </div>
      </div>

      <div className="gen-grid">
        {/* ---- membership ---- */}
        <div className="panel">
          <h2>Membership</h2>

          <div className="result-block">
            <div className="rb-head">
              <span>Plan</span>
            </div>
            <div className="rb-body">
              <b>{plan.label.replace(' member', '')}</b> — {limitText}
            </div>
          </div>

          <div className="result-block">
            <div className="rb-head">
              <span>Status</span>
            </div>
            <div className={`rb-body ${status.cls}`}>
              <b>{status.text}</b> — {status.note}
            </div>
          </div>

          <div className="result-block">
            <div className="rb-head">
              <span>Email</span>
            </div>
            <div className="rb-body">{user?.email}</div>
          </div>

          <button
            className="btn btn-ghost btn-block"
            onClick={() => toast('Manage your plan from your Systeme.io account')}
          >
            Manage billing on Systeme.io
          </button>
        </div>

        {/* ---- profile & security ---- */}
        <div className="panel">
          <h2>Profile &amp; security</h2>

          <div className="field">
            <label htmlFor="acc-name">Full name</label>
            <input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="acc-email">Email</label>
            <input id="acc-email" value={user?.email || ''} disabled readOnly />
            <div className="hint">
              Email is linked to your Systeme.io purchase and can't be changed here.
            </div>
          </div>

          <button
            className="btn btn-ghost btn-block"
            onClick={sendReset}
            disabled={busy}
          >
            {busy ? 'Sending…' : 'Send password reset email'}
          </button>
        </div>
      </div>
    </div>
  )
}
