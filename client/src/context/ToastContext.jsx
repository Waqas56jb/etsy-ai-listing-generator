import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import Toast from '../components/Toast.jsx'

const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState('Copied')
  const [show, setShow] = useState(false)
  const timer = useRef(null)

  const toast = useCallback((m) => {
    setMsg(m)
    setShow(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setShow(false), 2200)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <Toast msg={msg} show={show} />
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
