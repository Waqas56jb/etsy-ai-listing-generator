import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import Toast from '../components/Toast.jsx'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState('Saved')
  const [show, setShow] = useState(false)
  const [bad, setBad] = useState(false)
  const timer = useRef(null)

  const fire = useCallback((m, isBad) => {
    setMsg(m)
    setBad(Boolean(isBad))
    setShow(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setShow(false), 2600)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  const value = useMemo(
    () => ({
      toast: (m) => fire(m, false),
      toastError: (m) => fire(typeof m === 'string' ? m : m?.message || 'Something went wrong', true),
    }),
    [fire],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Toast msg={msg} show={show} bad={bad} />
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
