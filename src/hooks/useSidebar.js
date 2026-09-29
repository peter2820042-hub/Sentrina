import { useState, useEffect, useRef, useCallback } from 'react'

export default function useSidebar(initialOpen = true) {
  const [sidebarOpen, setSidebarOpen] = useState(initialOpen)
  const sidebarRef = useRef(null)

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
