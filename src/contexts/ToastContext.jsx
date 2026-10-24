import { createContext, useContext, useState, useCallback, useRef } from 'react'
import ToastItem from './ToastItem'
import './Toast.css'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef({})
  const recentToasts = useRef(new Map())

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

  const showToast = useCallback((typeOrMessage, maybeMessage, options = {}) => {
    // Normalization to accept both showToast(type, message) AND showToast(message, type)
    let type = 'info';
    let message = '';

    const validTypes = ['success', 'error', 'warning', 'info'];

    if (validTypes.includes(typeOrMessage)) {
      type = typeOrMessage;
      message = typeof maybeMessage === 'string' ? maybeMessage : (maybeMessage?.message || '');
    } else if (typeof maybeMessage === 'string' && validTypes.includes(maybeMessage)) {
      type = maybeMessage;
      message = typeof typeOrMessage === 'string' ? typeOrMessage : (typeOrMessage?.message || '');
    } else {
      message = typeof typeOrMessage === 'string' ? typeOrMessage : (typeOrMessage?.message || '');
      if (typeof maybeMessage === 'string') message += ` ${maybeMessage}`;
    }

    const { title = '', duration = 4000, key } = options
    
    // Deduplication key: prevent identical toasts within 1000ms
    const dedupKey = `${type}:${title}:${message}`
    const now = Date.now()
    if (recentToasts.current.has(dedupKey) && (now - recentToasts.current.get(dedupKey)) < 1000) {
      return null
    }
    recentToasts.current.set(dedupKey, now)

    // Cleanup old keys after 2 seconds
    setTimeout(() => {
      recentToasts.current.delete(dedupKey)
    }, 2000)

    const id = key || `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`

    setToasts((prev) => {
      // Remove any existing toast with same key or exact same message to avoid duplicates
      const filtered = prev.filter((t) => (key ? t.key !== key : true) && !(t.type === type && t.message === message))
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
