import React, { useEffect, useState } from 'react'
import { userAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import './AccountRequestsPage.css'

const ROLE_COLOR = {
  ADMIN: 'var(--accent-red)',
  RESPONSIBLE: 'var(--accent-orange)',
  VIEWER: 'var(--accent-blue)',
  SUPER_ADMIN: '#a855f7',
}

function UserAvatar({ name, size = 46 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: 10, flexShrink: 0,
      background: 'linear-gradient(135deg, var(--accent-blue), #0a0e1a)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--font-display)', fontSize: size * 0.4,
      fontWeight: 700, color: 'white'
    }}>
      {name?.[0]?.toUpperCase()}
    </div>
  )
}

export default function AccountRequestsPage() {
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)
  const { showToast } = useToast()
  const { user } = useAuth()
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'

  const load = async () => {
    setLoading(true)
    try {
      // SUPER_ADMIN sees all pending, others see only their site
      const res = await userAPI.getPending(isSuperAdmin ? null : user?.siteId)
      setPending(res.data)
    } catch {
      showToast('Failed to load requests', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleApprove = async (id, name) => {
    try {
      await userAPI.approve(id)
      showToast(`Account approved — ${name} can now login`, 'success')
      load()
    } catch {
      showToast('Failed to approve account', 'error')
    }
  }

  const handleReject = async (id, name) => {
    if (!window.confirm(`Reject account request from "${name}"?`)) return
    try {
      await userAPI.reject(id)
      showToast(`Request from "${name}" rejected`, 'info')
      load()
    } catch {
      showToast('Failed to reject request', 'error')
    }
  }

  return (
    <div className="ar-page fade-in">
      <div className="page-header">
        <div>
          <h2 className="page-h2">Account Requests</h2>
          <p className="page-desc">
            {pending.length === 0
              ? 'No pending requests'
              : `${pending.length} account request${pending.length > 1 ? 's' : ''} waiting for approval`}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="page-loading">Loading requests...</div>
      ) : pending.length === 0 ? (
        <div className="ar-empty">
          <div className="ar-empty-icon">✓</div>
          <div className="ar-empty-title">All caught up</div>
          <div className="ar-empty-sub">No pending account requests at this time.</div>
        </div>
      ) : (
        <div className="ar-list">
          {pending.map(u => (
            <div key={u.userId} className="ar-card">
              <UserAvatar name={u.name} size={52} />

              <div className="ar-info">
                <div className="ar-name">{u.name}</div>
                <div className="ar-email">{u.email}</div>
                <div className="ar-meta">
                  <span
                    className="ar-role-badge"
                    style={{ color: ROLE_COLOR[u.roleName?.toUpperCase()] || 'var(--accent-blue)' }}
                  >
                    {u.roleName}
                  </span>
                  {u.siteName && <span className="ar-site-badge">🏭 {u.siteName}</span>}
                  <span className="ar-status-badge">PENDING</span>
                </div>
              </div>

              <div className="ar-actions">
                <button className="ar-approve-btn" onClick={() => handleApprove(u.userId, u.name)}>
                  ✓ Approve
                </button>
                <button className="ar-reject-btn" onClick={() => handleReject(u.userId, u.name)}>
                  ✕ Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
