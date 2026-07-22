import { createContext, useCallback, useContext, useState } from 'react'
import { seedHistory } from '../lib/listing.js'

const ListingsContext = createContext(null)

/**
 * Holds the demo listing history + monthly usage counter.
 * Mirrors the module-level `history` / `usedThisMonth` state of the
 * original single-file app: it survives tab switches and navigation
 * for as long as the app stays mounted.
 */
export function ListingsProvider({ children }) {
  const [history, setHistory] = useState(seedHistory)
  const [usedThisMonth, setUsedThisMonth] = useState(12)

  const addListing = useCallback((product, title) => {
    setHistory((h) => [{ id: Date.now(), product, title, created: Date.now() }, ...h])
    setUsedThisMonth((n) => n + 1)
  }, [])

  return (
    <ListingsContext.Provider value={{ history, usedThisMonth, addListing }}>
      {children}
    </ListingsContext.Provider>
  )
}

export const useListings = () => useContext(ListingsContext)
