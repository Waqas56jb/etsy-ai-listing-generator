import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../lib/api.js'
import { useToast } from '../context/ToastContext.jsx'
import { API_BASE } from '../config.js'

const ACTION_CLASS = { grant: 'grant', revoke: 'revoke', suspend: 'suspend', ignored: 'ignored' }

export default function WebhooksTab() {
  const { toast, toastError } = useToast()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const s = await adminApi.stats()
      setEvents(s.recentEvents || [])
    } catch (e) {
      toastError(e)
    } finally {
      setLoading(false)
    }
  }, [toastError])

  useEffect(() => {
    load()
  }, [load])

  const healthy = events.length > 0
  const webhookUrl = `${API_BASE}/api/webhooks/systeme`

  const copy = (text, label) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => toast(`${label} copied`))
      .catch(() => toastError('Could not copy'))
  }

  return (
    <div>
      <div className="head">
        <div>
          <h1>Systeme.io events</h1>
          <p>
            Live log of membership webhooks. Access updates automatically — nothing to do here.
          </p>
        </div>
        <span className={`badge ${healthy ? 'active' : 'expired'}`}>
          {loading ? 'checking…' : healthy ? 'webhook healthy' : 'no events yet'}
        </span>
      </div>

      <div className="panel">
        <h2>
          Recent events
          <button className="btn btn-sm btn-ghost" onClick={load} disabled={loading}>
            Refresh
          </button>
        </h2>

        {loading ? (
          <div className="empty">
            <span className="spinner" /> Loading events…
          </div>
        ) : !events.length ? (
          <div className="empty">
            No webhook events recorded yet. Once Systeme.io fires its first purchase, it appears
            here within seconds.
          </div>
        ) : (
          <div className="log">
            {events.map((e) => (
              <div className="line" key={e.id}>
                <span className={`ev ${ACTION_CLASS[e.action] || 'info'}`}>
                  {(e.action || 'info').toUpperCase()}
                </span>
                {e.event_type} · {e.email}
                {e.detail ? ` · ${e.detail}` : ''}
                <span className="t">{new Date(e.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel">
        <h2>Webhook endpoint</h2>
        <div className="field">
          <label>Paste this URL into Systeme.io → Settings → Webhooks</label>
          <input readOnly value={webhookUrl} onClick={() => copy(webhookUrl, 'Webhook URL')} />
          <div className="hint">Click to copy.</div>
        </div>
        <div className="field">
          <label>Signing secret</label>
          <input readOnly type="password" value="•••••••••••••••••••••" />
          <div className="hint">
            Held server-side as <code className="mono">SYSTEME_WEBHOOK_SECRET</code> and never sent
            to the browser. Every event is verified against it before access changes.
          </div>
        </div>
        <div className="wf-note">
          Handled events: <code className="mono">sale.completed</code>,{' '}
          <code className="mono">subscription.started</code>,{' '}
          <code className="mono">subscription.cancelled</code>,{' '}
          <code className="mono">subscription.expired</code>,{' '}
          <code className="mono">payment.failed</code>,{' '}
          <code className="mono">payment.recovered</code>. Anything else is logged and ignored.
        </div>
      </div>
    </div>
  )
}
