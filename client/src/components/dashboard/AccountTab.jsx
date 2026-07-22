import { useState } from 'react'
import { useToast } from '../../context/ToastContext.jsx'

export default function AccountTab({ user, plan }) {
  const toast = useToast()
  const [name, setName] = useState(user?.name || '')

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
              <b>{plan.label.replace(' member', '')}</b> — unlimited listings, permanent access
            </div>
          </div>

          <div className="result-block">
            <div className="rb-head">
              <span>Status</span>
            </div>
            <div className="rb-body text-ok">
              <b>● Active</b> — synced with Systeme.io
            </div>
          </div>

          <div className="result-block">
            <div className="rb-head">
              <span>Member since</span>
            </div>
            <div className="rb-body">{user?.since || '2026'}</div>
          </div>

          <button
            className="btn btn-ghost btn-block"
            onClick={() => toast('Opens your Systeme.io billing portal (demo)')}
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
            className="btn btn-primary btn-block mb-3"
            onClick={() => toast('Profile saved')}
          >
            Save changes
          </button>
          <button
            className="btn btn-ghost btn-block"
            onClick={() => toast('Password reset email sent (demo)')}
          >
            Send password reset email
          </button>
        </div>
      </div>
    </div>
  )
}
