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

function authHeaders() {
  const token = store.get('lp_token')
  return token ? { Authorization: 'Bearer ' + token } : {}
}

async function handle(res) {
  const text = await res.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    /* non-JSON body — fall through to a status-based message */
  }
  if (!res.ok) throw new ApiError(json?.error || `Request failed (${res.status})`, res.status)
  return json
}

async function send(method, path, body) {
  let res
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...authHeaders(),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
  } catch {
    throw new ApiError('Cannot reach the server. Please try again.', 0)
  }
  return handle(res)
}

export const apiPost = (path, body) => send('POST', path, body ?? {})
export const apiGet = (path) => send('GET', path)

/** multipart POST (used for the mockup upload) — never sets Content-Type so the
 *  browser can add the correct multipart boundary. */
export async function apiUpload(path, formData) {
  let res
  try {
    res = await fetch(API_BASE + path, {
      method: 'POST',
      headers: { ...authHeaders() },
      body: formData,
    })
  } catch {
    throw new ApiError('Cannot reach the server. Please try again.', 0)
  }
  return handle(res)
}
