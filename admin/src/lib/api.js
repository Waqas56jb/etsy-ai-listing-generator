import { API_BASE } from '../config.js'
import { store } from './storage.js'

/** Thrown for any non-2xx response so callers can show `err.message`. */
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request(method, path, body) {
  const token = store.get('lp_admin_token')
  let res
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
  } catch (e) {
    throw new ApiError(`Cannot reach the API at ${API_BASE}. Is the server running?`, 0)
  }

  const text = await res.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    /* non-JSON body — fall through to the status-based message */
  }

  if (!res.ok) throw new ApiError(json?.error || `Request failed (${res.status})`, res.status)
  return json
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b ?? {}),
  put: (p, b) => request('PUT', p, b),
  patch: (p, b) => request('PATCH', p, b),
  del: (p) => request('DELETE', p),
}

/* ---------- endpoint helpers ---------- */
export const adminApi = {
  login: (email, password) => request('POST', '/api/auth/login', { email, password }),

  stats: () => api.get('/api/admin/stats'),

  users: () => api.get('/api/admin/users'),
  addUser: (u) => api.post('/api/admin/users', u),
  updateUser: (id, patch) => api.patch(`/api/admin/users/${id}`, patch),
  deleteUser: (id) => api.del(`/api/admin/users/${id}`),

  workflow: () => api.get('/api/admin/workflow'),
  saveWorkflow: (prompt_template, model) =>
    api.put('/api/admin/workflow', { prompt_template, model }),
  workflowVersions: () => api.get('/api/admin/workflow/versions'),
  restoreWorkflow: (id) => api.post(`/api/admin/workflow/restore/${id}`),
  testWorkflow: (inputs) => api.post('/api/admin/workflow/test', { inputs }),

  settings: () => api.get('/api/admin/settings'),
  saveSettings: (patch) => api.put('/api/admin/settings', patch),
}
