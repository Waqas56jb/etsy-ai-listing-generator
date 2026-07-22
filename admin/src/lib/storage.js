/* tiny safe storage (falls back to memory when localStorage is blocked) */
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
      /* memory fallback below */
    }
    mem[k] = v
  },
  del(k) {
    try {
      localStorage.removeItem(k)
    } catch (e) {
      /* memory fallback below */
    }
    delete mem[k]
  },
}
