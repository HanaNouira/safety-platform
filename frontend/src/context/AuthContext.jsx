import React, { createContext, useContext, useState, useEffect, useRef } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  // For SUPER_ADMIN: currently selected site (null = all sites)
  const [selectedSiteId, setSelectedSiteId] = useState(null)
  const [selectedSiteName, setSelectedSiteName] = useState(null)
  const sessionCheckRef = useRef(null)

  useEffect(() => {
    const token = sessionStorage.getItem('token')
    const userData = sessionStorage.getItem('user')
    if (token && userData) {
      setUser(JSON.parse(userData))
    }
    setLoading(false)
  }, [])

  // Session polling — check every 5 seconds if session is still valid
  useEffect(() => {
    if (!user) {
      if (sessionCheckRef.current) {
        clearInterval(sessionCheckRef.current)
        sessionCheckRef.current = null
      }
      return
    }

    const checkSession = async () => {
      const token = sessionStorage.getItem('token')
      if (!token) return
      try {
        const res = await fetch('/api/auth/session-check', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        if (res.status === 401) {
          sessionStorage.removeItem('token')
          sessionStorage.removeItem('user')
          sessionStorage.removeItem('selectedSiteId')
          sessionStorage.removeItem('selectedSiteName')
          setUser(null)
          setSelectedSiteId(null)
          setSelectedSiteName(null)
          window.location.href = '/login'
        }
      } catch {
        // Network error — ignore, will retry
      }
    }

    sessionCheckRef.current = setInterval(checkSession, 5000)
    return () => {
      if (sessionCheckRef.current) {
        clearInterval(sessionCheckRef.current)
      }
    }
  }, [user])

  const login = (token, userData) => {
    sessionStorage.setItem('token', token)
    sessionStorage.setItem('user', JSON.stringify(userData))
    setUser(userData)
    setSelectedSiteId(null)
    setSelectedSiteName(null)
    sessionStorage.removeItem('selectedSiteId')
    sessionStorage.removeItem('selectedSiteName')
  }

  const logout = () => {
    try {
      const token = sessionStorage.getItem('token')
      if (token) {
        fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        }).catch(() => {})
      }
    } catch {}
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('user')
    sessionStorage.removeItem('selectedSiteId')
    sessionStorage.removeItem('selectedSiteName')
    setUser(null)
    setSelectedSiteId(null)
    setSelectedSiteName(null)
  }

  // SUPER_ADMIN can switch sites
  const switchSite = (siteId, siteName) => {
    setSelectedSiteId(siteId)
    setSelectedSiteName(siteName)
    if (siteId) {
      sessionStorage.setItem('selectedSiteId', siteId)
      sessionStorage.setItem('selectedSiteName', siteName)
    } else {
      sessionStorage.removeItem('selectedSiteId')
      sessionStorage.removeItem('selectedSiteName')
    }
  }

  const getEffectiveSiteId = () => {
    if (selectedSiteId) return selectedSiteId
    return user?.siteId || null
  }

  const getEffectiveSiteName = () => {
    if (selectedSiteName) return selectedSiteName
    return user?.siteName || 'No Site'
  }

  const isViewingOwnSite = () => {
    if (user?.role === 'SUPER_ADMIN') return true
    if (!selectedSiteId) return true
    return selectedSiteId === user?.siteId
  }

  const hasPermission = (permission) => {
    if (!user) return false
    if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') return true
    const rolePermissions = {
      RESPONSIBLE: ['VIEW_DASHBOARD', 'MANAGE_BARRIERS', 'VIEW_CHECKLIST', 'VALIDATE_CHECKLIST', 'VIEW_CUMULATIVE_RISK', 'AI_ANALYSIS'],
      VIEWER: ['VIEW_DASHBOARD', 'VIEW_CHECKLIST', 'VIEW_REPORTS']
    }
    return rolePermissions[user.role]?.includes(permission) ?? false
  }

  return (
    <AuthContext.Provider value={{
      user, login, logout, hasPermission, loading,
      selectedSiteId, selectedSiteName,
      switchSite, getEffectiveSiteId, getEffectiveSiteName,
      isViewingOwnSite
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
