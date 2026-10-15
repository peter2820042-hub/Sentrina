import { useState, useEffect, useRef, useCallback } from 'react'
import { useLocation } from 'react-router-dom'

export default function useSidebar(initialOpen = false) {
  const [sidebarOpen, setSidebarOpen] = useState(initialOpen)
  const sidebarRef = useRef(null)
  const location = useLocation()

  const toggleSidebar = useCallback(() => setSidebarOpen(prev => !prev), [])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sidebarOpen && sidebarRef.current && !sidebarRef.current.contains(event.target)) {
        setSidebarOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [sidebarOpen])

  return { sidebarOpen, setSidebarOpen, sidebarRef, toggleSidebar }
}
