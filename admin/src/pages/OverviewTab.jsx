import { useEffect, useState } from 'react'
import { adminApi } from '../lib/api.js'
import { useToast } from '../context/ToastContext.jsx'

export default function OverviewTab() {
  const { toastError } = useToast()
  const [stats, setStats] = useState(null)
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.all([adminApi.stats(), adminApi.settings()])
      .then(([s, cfg]) => {
        if (cancelled) return
        setStats(s)
        setSettings(cfg.settings)
      })
      .catch((e) => !cancelled && toastError(e))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [toastError])

  return (
    <div>
      <div className="head">
        <div>
          <h1>Overview</h1>
          <p>What's happening across ListingPress right now.</p>
        </div>
        <span className="mono text-[.68rem] text-muted">{new Date().toLocaleString()}</span>
      </div>

      <div className="stat-row">
        <div className="stat">
          <span className="mono">Active members</span>
          <b>{loading ? '—' : stats?.activeUsers ?? 0}</b>
          <span className="delta">status = active</span>
        </div>
        <div className="stat">
          <span className="mono">Lifetime members</span>
          <b>{loading ? '—' : stats?.lifetimeUsers ?? 0}</b>
          <span className="delta">never expire</span>
        </div>
        <div className="stat">
          <span className="mono">Listings this month</span>
          <b>{loading ? '—' : stats?.monthListings ?? 0}</b>
          <span className="delta">{(stats?.tokensThisMonth ?? 0).toLocaleString()} tokens</span>
        </div>
        <div className="stat">
          <span className="mono">Est. OpenAI spend</span>
          <b>{loading ? '—' : `$${(stats?.estimatedSpend ?? 0).toFixed(2)}`}</b>
          <span className="delta neg">at ${stats?.costRate ?? 0}/1k tokens</span>
        </div>
      </div>

      <div className="two">
        <div className="panel">
          <h2>Most active members (30d)</h2>
          {loading ? (
            <div className="empty">
              <span className="spinner" /> Loading…
            </div>
          ) : !stats?.topUsers?.length ? (
            <div className="empty">No listings generated in the last 30 days yet.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Plan</th>
                    <th>Listings</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.topUsers.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <span className="avatar">{(u.name || '?')[0].toUpperCase()}</span>
                        {u.name}
                      </td>
                      <td>
                        <span className={`badge ${u.plan || 'none'}`}>{u.plan || 'none'}</span>
                      </td>
                      <td className="mono">{u.listings}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="panel">
          <h2>
            Data retention <span className="badge active">automated</span>
          </h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Rule</th>
                  <th>Status</th>
                  <th>Window</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Delete generated listings</td>
                  <td>
                    <span className="badge active">on</span>
                  </td>
                  <td className="mono">{settings?.retention?.listing_days ?? 7} days</td>
                </tr>
                <tr>
                  <td>Delete uploaded images</td>
                  <td>
                    <span className="badge active">on</span>
                  </td>
                  <td className="mono">{settings?.retention?.image_hours ?? 24} hours</td>
                </tr>
                <tr>
                  <td>Purge failed uploads</td>
                  <td>
                    <span className="badge active">on</span>
                  </td>
                  <td className="mono">immediate</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-[14px] text-[.8rem] text-muted">
            Uploads are analysed in memory and never written to disk. The retention sweep runs
            hourly on the API and removes listings past their expiry.
          </p>
        </div>
      </div>
    </div>
  )
}
