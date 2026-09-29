import { createContext, useContext, useState, useCallback, useRef } from 'react'
import ToastItem from './ToastItem'
import './Toast.css'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef({})

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
    if (timers.current[id]) {
      clearTimeout(timers.current[id])
      delete timers.current[id]
    }
  }, [])

  const dismissToast = useCallback((key) => {
    setToasts((prev) => {
      const target = prev.find((t) => t.key === key)
      if (target && timers.current[target.id]) {
        clearTimeout(timers.current[target.id])
        delete timers.current[target.id]
      }
      return prev.filter((t) => t.key !== key)
    })
  }, [])

  const showToast = useCallback((type, message, options = {}) => {
    const { title = '', duration = 4000, key } = options
    const id = key || `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`

    setToasts((prev) => {
      const filtered = key ? prev.filter((t) => t.key !== key) : prev
      return [...filtered, { id, key, type, title, message, duration }]
    })

    if (timers.current[id]) clearTimeout(timers.current[id])
    if (duration > 0) {
      timers.current[id] = setTimeout(() => removeToast(id), duration)
    }

    return id
  }, [removeToast])

  return (
    <ToastContext.Provider value={{ showToast, removeToast, dismissToast }}>
      {children}
      <div className="toast-container" role="region" aria-live="polite">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return ctx
}
