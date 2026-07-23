import { useCallback, useEffect, useMemo, useState } from 'react'
import Modal from '../components/Modal.jsx'
import { adminApi } from '../lib/api.js'
import { useToast } from '../context/ToastContext.jsx'

const STATUSES = ['active', 'pending_payment', 'grace', 'inactive', 'blocked']

export default function UsersTab() {
  const { toast, toastError } = useToast()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showAdd, setShowAdd] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { users } = await adminApi.users()
      setUsers(users)
    } catch (e) {
      toastError(e)
    } finally {
      setLoading(false)
    }
  }, [toastError])

  useEffect(() => {
    load()
  }, [load])

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return users.filter(
      (u) =>
        (!needle ||
          (u.full_name || '').toLowerCase().includes(needle) ||
          (u.email || '').toLowerCase().includes(needle)) &&
        (!statusFilter || u.status === statusFilter),
    )
  }, [users, q, statusFilter])

  /* optimistic patch, rolled back if the API rejects it */
  const patch = async (u, body, message) => {
    const before = users
    setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, ...body } : x)))
    try {
      await adminApi.updateUser(u.id, body)
      toast(message)
    } catch (e) {
      setUsers(before)
      toastError(e)
    }
  }

  const remove = async (u) => {
    const label = u.full_name || u.email
    if (!confirm(`Remove ${label}? Their account, listings and usage history will be deleted.`))
      return
    const before = users
    setUsers((list) => list.filter((x) => x.id !== u.id))
    try {
      await adminApi.deleteUser(u.id)
      toast(`${label} removed`)
    } catch (e) {
      setUsers(before)
      toastError(e)
    }
  }

  return (
    <div>
      <div className="head">
        <div>
          <h1>Users</h1>
          <p>Add, block or remove members and adjust monthly limits.</p>
        </div>
        <button className="btn btn-magenta" onClick={() => setShowAdd(true)}>
          + Add user
        </button>
      </div>

      <div className="panel">
        <h2>
          All members
          <span className="search">
            <input
              placeholder="Search name or email…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </span>
        </h2>

        {loading ? (
          <div className="empty">
            <span className="spinner" /> Loading members…
          </div>
        ) : !shown.length ? (
          <div className="empty">
            {users.length ? 'No members match that filter.' : 'No members yet.'}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="cardify">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th>Limit / month</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((u) => (
                  <UserRow key={u.id} u={u} onPatch={patch} onRemove={remove} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAdd && (
        <AddUserModal
          onClose={() => setShowAdd(false)}
          onAdded={() => {
            setShowAdd(false)
            load()
          }}
        />
      )}
    </div>
  )
}

function UserRow({ u, onPatch, onRemove }) {
  const [limit, setLimit] = useState(u.custom_limit ?? '')

  useEffect(() => setLimit(u.custom_limit ?? ''), [u.custom_limit])

  const commitLimit = () => {
    const raw = String(limit).trim()
    const next = raw === '' ? null : Number(raw)
    if (next !== null && (!Number.isFinite(next) || next < 0)) {
      setLimit(u.custom_limit ?? '')
      return
    }
    if (next === (u.custom_limit ?? null)) return
    onPatch(
      u,
      { custom_limit: next },
      next === null
        ? `${u.full_name || u.email} back on the plan default`
        : `${u.full_name || u.email}'s limit set to ${next}/mo`,
    )
  }

  const isLifetime = u.plan === 'lifetime'

  return (
    <tr>
      <td data-role="title">
        <span className="avatar">{(u.full_name || u.email || '?')[0].toUpperCase()}</span>
        <b>{u.full_name || '—'}</b>
        <br />
        <span className="ml-[44px] text-[.78rem] text-muted">{u.email}</span>
      </td>
      <td data-label="Plan">
        <span className={`badge ${u.plan || 'none'}`}>{u.plan || 'none'}</span>
      </td>
      <td data-label="Status">
        <span className={`badge ${u.status}`}>{u.status}</span>
      </td>
      <td className="mono" data-label="Limit / mo">
        {isLifetime ? (
          '∞'
        ) : (
          <input
            className="limit-input"
            value={limit}
            placeholder="default"
            onChange={(e) => setLimit(e.target.value)}
            onBlur={commitLimit}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        )}
      </td>
      <td className="mono text-[.76rem]" data-label="Joined">
        {u.created_at ? new Date(u.created_at).toISOString().slice(0, 10) : '—'}
      </td>
      <td data-role="actions">
        <div className="row-actions">
          {u.status === 'blocked' ? (
            <button
              className="btn btn-sm btn-ghost"
              onClick={() => onPatch(u, { status: 'active' }, `${u.full_name || u.email} unblocked`)}
            >
              Unblock
            </button>
          ) : (
            <button
              className="btn btn-sm btn-ghost"
              onClick={() =>
                onPatch(u, { status: 'blocked' }, `${u.full_name || u.email} blocked — access revoked`)
              }
            >
              Block
            </button>
          )}
          <button className="btn btn-sm btn-danger" onClick={() => onRemove(u)}>
            Remove
          </button>
        </div>
      </td>
    </tr>
  )
}

function AddUserModal({ onClose, onAdded }) {
  const { toast, toastError } = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [plan, setPlan] = useState('monthly')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (!name.trim() || !email.trim()) {
      toastError('Name and email are required')
      return
    }
    setBusy(true)
    try {
      await adminApi.addUser({ name: name.trim(), email: email.trim(), plan })
      toast(`${name.trim()} added — invite email sent`)
      onAdded()
    } catch (e) {
      toastError(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Add user manually" onClose={onClose}>
      <div className="field">
        <label>Full name</label>
        <input placeholder="Jane Seller" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label>Email</label>
        <input
          type="email"
          placeholder="jane@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="field">
        <label>Plan</label>
        <select value={plan} onChange={(e) => setPlan(e.target.value)}>
          <option value="monthly">Monthly</option>
          <option value="annual">Annual</option>
          <option value="lifetime">Lifetime</option>
        </select>
        <div className="hint">
          The member receives a set-password email and is activated immediately — use this only for
          people who paid outside Systeme.io.
        </div>
      </div>
      <div className="mt-[6px] flex gap-[10px]">
        <button className="btn btn-magenta flex-1" onClick={submit} disabled={busy}>
          {busy ? (
            <>
              <span className="spinner" /> Adding…
            </>
          ) : (
            'Add & send invite'
          )}
        </button>
        <button className="btn btn-ghost" onClick={onClose} disabled={busy}>
          Cancel
        </button>
      </div>
    </Modal>
  )
}
