import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../lib/api.js'
import { useToast } from '../context/ToastContext.jsx'

export default function SettingsTab() {
  const { toast, toastError } = useToast()
  const [limits, setLimits] = useState({ monthly: 50, annual: 100 })
  const [retention, setRetention] = useState({ listing_days: 7, image_hours: 24 })
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { settings } = await adminApi.settings()
      setLimits(settings.limits)
      setRetention(settings.retention)
    } catch (e) {
      toastError(e)
    } finally {
      setLoading(false)
    }
  }, [toastError])

  useEffect(() => {
    load()
  }, [load])

  const save = async (key, payload, message) => {
    setBusy(key)
    try {
      const { settings } = await adminApi.saveSettings(payload)
      setLimits(settings.limits)
      setRetention(settings.retention)
      toast(message)
    } catch (e) {
      toastError(e)
    } finally {
      setBusy('')
    }
  }

  return (
    <div>
      <div className="head">
        <div>
          <h1>Settings</h1>
          <p>Global limits and retention rules.</p>
        </div>
      </div>

      <div className="two">
        <div className="panel">
          <h2>Default monthly limits</h2>

          <div className="field">
            <label htmlFor="s-monthly">Monthly plan — listings / month</label>
            <input
              id="s-monthly"
              type="number"
              min="0"
              value={limits.monthly}
              disabled={loading}
              onChange={(e) => setLimits({ ...limits, monthly: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="s-annual">Annual plan — listings / month</label>
            <input
              id="s-annual"
              type="number"
              min="0"
              value={limits.annual}
              disabled={loading}
              onChange={(e) => setLimits({ ...limits, annual: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Lifetime plan — listings / month</label>
            <input value="Unlimited" disabled readOnly />
          </div>

          <div className="hint mb-4">
            Per-user overrides are set in the Users tab and win over these defaults. Limits reset on
            the 1st.
          </div>
          <button
            className="btn btn-magenta"
            disabled={loading || busy === 'limits'}
            onClick={() => save('limits', { limits }, 'Default limits saved')}
          >
            {busy === 'limits' ? (
              <>
                <span className="spinner" /> Saving…
              </>
            ) : (
              'Save limits'
            )}
          </button>
        </div>

        <div className="panel">
          <h2>Data retention</h2>

          <div className="field">
            <label htmlFor="s-days">Delete generated listings after (days)</label>
            <input
              id="s-days"
              type="number"
              min="1"
              value={retention.listing_days}
              disabled={loading}
              onChange={(e) => setRetention({ ...retention, listing_days: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="s-hours">Delete uploaded images after (hours, max)</label>
            <input
              id="s-hours"
              type="number"
              min="1"
              value={retention.image_hours}
              disabled={loading}
              onChange={(e) => setRetention({ ...retention, image_hours: e.target.value })}
            />
          </div>

          <div className="hint mb-4">
            Images are always deleted immediately after processing; this is the hard ceiling. The
            listing window applies to listings created from now on.
          </div>
          <button
            className="btn btn-magenta"
            disabled={loading || busy === 'retention'}
            onClick={() => save('retention', { retention }, 'Retention rules saved')}
          >
            {busy === 'retention' ? (
              <>
                <span className="spinner" /> Saving…
              </>
            ) : (
              'Save retention'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
