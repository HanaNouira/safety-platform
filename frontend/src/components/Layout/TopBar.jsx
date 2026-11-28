import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { siteAPI } from '../../services/api'
import NotificationBell from '../Notifications/NotificationBell'
import './TopBar.css'

const pageTitles = {
  '/dashboard': { title: 'Home', subtitle: 'System Overview' },
  '/bowtie': { title: 'Bowtie Diagram', subtitle: 'LOPC Risk Visualization' },
  '/barriers': { title: 'Barriers', subtitle: 'Safety Barrier Management' },
  '/checklists': { title: 'Checklists', subtitle: 'Barrier Verification Checklists' },
  '/deviations': { title: 'Deviation Reports', subtitle: 'Reported Barrier Deviations' },
  '/users': { title: 'Users', subtitle: 'User Management' },
  '/audit': { title: 'Audit Log', subtitle: 'Platform Activity History' },
  '/account-requests': { title: 'Account Requests', subtitle: 'Pending user registration approvals' },
  '/profile': { title: 'My Profile', subtitle: 'Account Settings' },
}

const ROLE_COLOR = {
  ADMIN: 'var(--accent-red)',
  RESPONSIBLE: 'var(--accent-orange)',
  VIEWER: 'var(--accent-blue)',
  SUPER_ADMIN: '#a855f7',
}

export default function TopBar({ onChatToggle }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout, switchSite, getEffectiveSiteName, isViewingOwnSite } = useAuth()
  const [showMenu, setShowMenu] = useState(false)
  const [sites, setSites] = useState([])
  const [showSiteSelector, setShowSiteSelector] = useState(false)

  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const isAdmin = user?.role === 'ADMIN' || isSuperAdmin
  const canSwitchSite = true // All users can switch sites (read-only on other sites)

  useEffect(() => {
    siteAPI.getAll().then(res => setSites(res.data)).catch(() => {})
  }, [])

  const page = pageTitles[location.pathname] || { title: 'Informations', subtitle: '' }
  const now = new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
  const role = user?.role?.toUpperCase() || ''
  const photoKey = `profile_photo_${user?.email}`
  const photo = localStorage.getItem(photoKey)
  const avatarColor = ROLE_COLOR[role] || 'var(--accent-blue)'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleSiteSelect = (site) => {
    if (site) {
      switchSite(site.siteId, site.name)
    } else {
      switchSite(null, null)
    }
    setShowSiteSelector(false)
    navigate('/dashboard')
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="page-title">
          <h1>{page.title}</h1>
          <span className="page-subtitle">{page.subtitle}</span>
        </div>
      </div>

      <div className="topbar-right">
        {/* Site indicator */}
        <div className="topbar-site-indicator" onClick={() => setShowSiteSelector(p => !p)}
             style={{ cursor: 'pointer' }}>
          <span className="site-icon">🏭</span>
          <span className="site-name">{getEffectiveSiteName()}</span>
          {!isViewingOwnSite() && <span className="site-readonly-badge">👁 READ ONLY</span>}
          <span className="site-chevron">▾</span>

          {/* Site selector dropdown */}
          {showSiteSelector && (
            <div className="site-selector-dropdown" onClick={e => e.stopPropagation()}>
              <button className="site-option" onClick={() => { setShowSiteSelector(false); navigate('/sites'); }}>
                <span>🌐</span> All Sites
              </button>
              <div className="site-dd-divider" />
              {sites.map(site => (
                <button key={site.siteId} className="site-option" onClick={() => handleSiteSelect(site)}>
                  <span>🏭</span> {site.name}
                  {site.siteId === user?.siteId && <span style={{marginLeft:'auto', fontSize:'10px', color:'var(--accent-green)'}}>● My Site</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="topbar-time">{now}</div>
        <div className="system-status">
          <span className="status-dot status-online" />
          <span>SYSTEM ONLINE</span>
        </div>

        {(user?.role?.toUpperCase() === 'ADMIN' || user?.role?.toUpperCase() === 'SUPER_ADMIN') && <NotificationBell />}

        <button className="ai-btn" onClick={onChatToggle}>
          <span className="ai-icon">◈</span>
          <span>AI Assistant</span>
        </button>

        {/* User menu */}
        <div className="topbar-user" onClick={() => setShowMenu(p => !p)}>
          {photo ? (
            <img src={photo} alt="avatar" className="topbar-avatar-photo" />
          ) : (
            <div className="topbar-avatar" style={{background: `linear-gradient(135deg, ${avatarColor}, #0a0e1a)`}}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
          )}
          <div className="topbar-user-info">
            <span className="topbar-user-name">{user?.name}</span>
            <span className="topbar-user-role" style={{color: avatarColor}}>{role}</span>
          </div>
          <span className="topbar-chevron">▾</span>

          {/* Dropdown menu */}
          {showMenu && (
            <div className="topbar-dropdown" onClick={e => e.stopPropagation()}>
              <button className="topbar-dd-item" onClick={() => { setShowMenu(false); navigate('/profile') }}>
                <span>👤</span> My Profile
              </button>
              <div className="topbar-dd-divider" />
              <button className="topbar-dd-item topbar-dd-logout" onClick={handleLogout}>
                <span>⏻</span> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
