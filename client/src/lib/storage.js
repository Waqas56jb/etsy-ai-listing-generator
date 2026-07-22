/* ---------- tiny safe storage (falls back to memory) ---------- */
const mem = {}

export const store = {
  get(k) {
    try {
      return localStorage.getItem(k) ?? mem[k] ?? null
    } catch (e) {
      return mem[k] ?? null
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v)
    } catch (e) {
      /* storage unavailable — memory fallback below still applies */
    }
    mem[k] = v
  },
  del(k) {
    try {
      localStorage.removeItem(k)
    } catch (e) {
      /* storage unavailable — memory fallback below still applies */
    }
    delete mem[k]
  },
}
