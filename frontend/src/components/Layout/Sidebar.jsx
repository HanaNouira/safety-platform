import React, { useState, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { userAPI } from '../../services/api'
import './Sidebar.css'

const NAV_ITEMS = [
  {
    path: '/dashboard',
    label: 'Home',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    ),
    roles: ['admin', 'responsible', 'viewer', 'super_admin', 'ADMIN', 'RESPONSIBLE', 'VIEWER', 'SUPER_ADMIN']
  },
  {
    path: '/bowtie',
    label: 'Bowtie Diagram',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="3"/>
        <path d="M3 12h6M15 12h6M12 3v6M12 15v6"/>
      </svg>
    ),
    roles: ['admin', 'responsible', 'viewer', 'super_admin', 'ADMIN', 'RESPONSIBLE', 'VIEWER', 'SUPER_ADMIN']
  },
  {
    path: '/barriers',
    label: 'Barriers',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 11l3 3L22 4"/>
        <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
      </svg>
    ),
    roles: ['admin', 'responsible', 'viewer', 'super_admin', 'ADMIN', 'RESPONSIBLE', 'VIEWER', 'SUPER_ADMIN']
  },
  {
    path: '/cumulative-risk',
    label: 'Cumulative Risk',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="18" height="18" rx="2"/>
        <path d="M3 9h18M9 3v18"/>
      </svg>
    ),
    roles: ['admin', 'responsible', 'super_admin', 'viewer', 'ADMIN', 'RESPONSIBLE', 'SUPER_ADMIN', 'VIEWER']
  },
  {
    path: '/users',
    label: 'User Management',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 00-3-3.87"/>
        <path d="M16 3.13a4 4 0 010 7.75"/>
      </svg>
    ),
    roles: ['admin', 'ADMIN', 'super_admin', 'SUPER_ADMIN']
  },
  {
    path: '/account-requests',
    label: 'Account Requests',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <line x1="19" y1="8" x2="19" y2="14"/>
        <line x1="22" y1="11" x2="16" y2="11"/>
      </svg>
    ),
    roles: ['admin', 'ADMIN', 'super_admin', 'SUPER_ADMIN'],
    badge: true
  },
  {
    path: '/audit',
    label: 'Audit Log',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="16" y1="13" x2="8" y2="13"/>
        <line x1="16" y1="17" x2="8" y2="17"/>
        <polyline points="10 9 9 9 8 9"/>
      </svg>
    ),
    roles: ['super_admin', 'SUPER_ADMIN']
  },
]

const ROLE_COLOR = {
  admin: 'var(--accent-red)',
  responsible: 'var(--accent-orange)',
  viewer: 'var(--accent-blue)'
}

export default function Sidebar({ collapsed, onToggle }) {
  const { user, logout, isViewingOwnSite } = useAuth()
  const navigate = useNavigate()
  const role = user?.role || ''
  const photoKey = `profile_photo_${user?.email}`
  const isAdmin = role.toUpperCase() === 'ADMIN' || role.toUpperCase() === 'SUPER_ADMIN'

  const [photo, setPhoto] = useState(() => localStorage.getItem(photoKey) || null)
  const [pendingCount, setPendingCount] = useState(0)

  useEffect(() => {
    const handleStorage = () => setPhoto(localStorage.getItem(photoKey) || null)
    window.addEventListener('profile-photo-updated', handleStorage)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener('profile-photo-updated', handleStorage)
      window.removeEventListener('storage', handleStorage)
    }
  }, [photoKey])

  // Poll pending requests count every 30s for admins
  useEffect(() => {
    if (!isAdmin) return
    const isSuperAdmin = role.toUpperCase() === 'SUPER_ADMIN'
    const fetchPending = () => {
      // SUPER_ADMIN sees all pending, ADMIN sees only their site
      const siteId = isSuperAdmin ? null : user?.siteId
      userAPI.getPending(siteId).then(res => setPendingCount(res.data?.length || 0)).catch(() => {})
    }
    fetchPending()
    const interval = setInterval(fetchPending, 30000)
    return () => clearInterval(interval)
  }, [isAdmin, role, user?.siteId])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const visibleItems = NAV_ITEMS.filter(item => {
    // Check role access
    if (!item.roles.some(r => r.toLowerCase() === role.toLowerCase())) return false
    // Hide User Management, Account Requests, and Audit Log when viewing another site (except SUPER_ADMIN)
    if (!isViewingOwnSite() && role.toUpperCase() !== 'SUPER_ADMIN') {
      if (item.path === '/users' || item.path === '/account-requests' || item.path === '/audit') return false
    }
    return true
  })

  const avatarColor = ROLE_COLOR[role.toLowerCase()] || 'var(--accent-blue)'

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>

      {/* Logo */}
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <img src="/AMILCAR.png" alt="Amilcar" className="sidebar-logo-img" />
          {!collapsed && (
            <div className="sidebar-logo-text">
              <span className="sidebar-logo-name">APO <span>Platform</span></span>
              <span className="sidebar-logo-sub">INDUSTRIAL RISK MANAGEMENT</span>
            </div>
          )}
        </div>
        <button className="sidebar-toggle" onClick={onToggle}>
          {collapsed ? '›' : '‹'}
        </button>
      </div>

      {!collapsed && <div className="sidebar-section-label">NAVIGATION</div>}

      {/* Nav items */}
      <nav className="sidebar-nav">
        {visibleItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            title={item.label}
          >
            <span className="nav-icon">{item.icon}</span>
            {!collapsed && <span className="nav-label">{item.label}</span>}
            {!collapsed && item.badge && pendingCount > 0 && (
              <span className="nav-badge">{pendingCount}</span>
            )}
            {collapsed && item.badge && pendingCount > 0 && (
              <span className="nav-badge-dot" />
            )}
          </NavLink>
        ))}
      </nav>

      {/* Logout button at bottom */}
      <div className="sidebar-footer">
        <button className="sidebar-logout-btn" onClick={handleLogout} title="Logout">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  )
}
