import { API_BASE } from '../config.js'
import { store } from './storage.js'

export async function apiPost(path, body) {
  if (!API_BASE) return null // demo mode

  const token = store.get('lp_token')
  const res = await fetch(API_BASE + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error((await res.json()).error || 'Request failed')
  return res.json()
}
