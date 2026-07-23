import { createContext, useCallback, useContext, useState } from 'react'
import { apiGet } from '../lib/api.js'

const ListingsContext = createContext(null)

/**
 * Real listing history + monthly usage, fetched from the API. The dashboard
 * calls refresh() on mount and after each generation.
 */
export function ListingsProvider({ children }) {
  const [history, setHistory] = useState([])
  const [usage, setUsage] = useState({ used: 0, limit: null, plan: null })
  const [ready, setReady] = useState(false)
  const [accessError, setAccessError] = useState(null) // set when the API returns 403

  const refresh = useCallback(async () => {
    try {
      const [u, l] = await Promise.all([apiGet('/api/usage'), apiGet('/api/listings')])
      setUsage(u)
      setHistory(l.listings || [])
      setAccessError(null)
    } catch (e) {
      // 403 → membership not active; surface the message, keep the app usable
      if (e.status === 403) setAccessError(e.message)
      else if (e.status === 401) setAccessError(null)
      // other errors (network) are left for the caller's toast
      throw e
    } finally {
      setReady(true)
    }
  }, [])

  /** prepend a freshly generated listing and bump the usage counter */
  const addListing = useCallback((listing) => {
    if (!listing) return
    setHistory((h) => [
      {
        id: listing.id,
        product_type: listing.product_type,
        title: listing.title,
        created_at: listing.created_at,
        expires_at: listing.expires_at,
      },
      ...h,
    ])
    setUsage((u) => ({ ...u, used: (u.used || 0) + 1 }))
  }, [])

  return (
    <ListingsContext.Provider
      value={{ history, usage, ready, accessError, refresh, addListing, setAccessError }}
    >
      {children}
    </ListingsContext.Provider>
  )
}

export const useListings = () => useContext(ListingsContext)
