import React, { useEffect, useState, useMemo } from 'react'
import { userAPI, roleAPI, siteAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import './UsersPage.css'

const EMPTY = { name: '', email: '', password: '', roleName: 'VIEWER', siteId: '' }

// Password validation rules
const PASSWORD_RULES = [
  { id: 'length',  label: 'At least 8 characters',        test: p => p.length >= 8 },
  { id: 'upper',   label: 'At least one uppercase letter', test: p => /[A-Z]/.test(p) },
  { id: 'lower',   label: 'At least one lowercase letter', test: p => /[a-z]/.test(p) },
  { id: 'digit',   label: 'At least one number',           test: p => /[0-9]/.test(p) },
  { id: 'special', label: 'At least one special character', test: p => /[^A-Za-z0-9]/.test(p) },
]

const ROLE_COLOR = {
  ADMIN: 'var(--accent-red)',
  RESPONSIBLE: 'var(--accent-orange)',
  VIEWER: 'var(--accent-blue)'
}

// Helper to get a user's photo from localStorage
function getUserPhoto(email) {
  return localStorage.getItem(`profile_photo_${email}`) || null
}

// Avatar component — shows photo if available, otherwise letter
function UserAvatar({ name, email, roleName, size = 46 }) {
  const [photo, setPhoto] = React.useState(() => getUserPhoto(email))

  React.useEffect(() => {
    const update = () => setPhoto(getUserPhoto(email))
    window.addEventListener('profile-photo-updated', update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener('profile-photo-updated', update)
      window.removeEventListener('storage', update)
    }
  }, [email])

  const color = ROLE_COLOR[roleName?.toUpperCase()] || 'var(--accent-blue)'

  if (photo) {
    return (
      <img
        src={photo}
        alt={name}
        style={{width: size, height: size, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--border-active)', flexShrink: 0}}
      />
    )
  }

  return (
    <div
      style={{
        width: size, height: size, borderRadius: 10, flexShrink: 0,
        background: `linear-gradient(135deg, ${color}, #0a0e1a)`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--font-display)', fontSize: size * 0.4, fontWeight: 700, color: 'white',
        position: 'relative'
      }}
    >
      {name?.[0]?.toUpperCase()}
    </div>
  )
}

export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [pendingUsers, setPendingUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [sites, setSites] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [editId, setEditId] = useState(null)
  const [error, setError] = useState('')
  const [selectedProfile, setSelectedProfile] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [siteFilter, setSiteFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const { user } = useAuth()

  const role = user?.role?.toUpperCase()
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN'
  const isSuperAdmin = role === 'SUPER_ADMIN'
  const { showToast } = useToast()

  // ADMIN cannot touch SUPER_ADMIN users
  const canEditUser = (targetUser) => {
    if (targetUser?.roleName?.toUpperCase() === 'SUPER_ADMIN' && !isSuperAdmin) return false
    return isAdmin
  }

  // ADMIN cannot assign SUPER_ADMIN role
  const availableRoles = (roles) => {
    if (isSuperAdmin) return roles
    return roles.filter(r => r.roleName?.toUpperCase() !== 'SUPER_ADMIN')
  }

  const load = async () => {
    try {
      // SUPER_ADMIN sees all users, others see only their own site
      const siteFilter = isSuperAdmin ? null : user?.siteId
      const [u, r, s] = await Promise.all([userAPI.getAll(siteFilter), roleAPI.getAll(), siteAPI.getAll()])
      setUsers(u.data.filter(usr => usr.status !== 'PENDING'))
      setRoles(r.data)
      setSites(s.data)
      // Load pending separately — don't block main list if it fails
      try {
        const p = await userAPI.getPending(isSuperAdmin ? null : user?.siteId)
        setPendingUsers(p.data)
      } catch {
        setPendingUsers([])
      }
    } catch (err) {
      console.error('Failed to load users:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Password validation for new users only
    if (!editId) {
      const checks = PASSWORD_RULES.map(r => r.test(form.password))
      if (!checks.every(Boolean)) {
        setError('Password does not meet the required conditions.')
        return
      }
    }

    try {
      const submitData = {
        ...form,
        roleName: form.roleName?.toUpperCase(),
        siteId: form.siteId || null,
        password: editId ? 'KEEP_CURRENT' : form.password
      }
      if (editId) {
        await userAPI.update(editId, submitData)
        showToast('User updated successfully', 'success')
      } else {
        await userAPI.create(submitData)
        showToast('User created successfully', 'success')
      }
      setShowForm(false)
      setForm(EMPTY)
      setEditId(null)
      await load()
    } catch (err) {
      console.error('Submit error:', err.response?.data)
      setError(err.response?.data?.error || err.response?.data?.roleName || 'Operation failed')
      showToast('Operation failed', 'error')
    }
  }

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete user "${name}"? This cannot be undone.`)) return
    try {
      await userAPI.delete(id)
      await load()
      showToast(`User "${name}" deleted`, 'info')
    } catch (err) {
      showToast('Failed to delete user', 'error')
    }
  }

  const handleRoleChange = async (id, roleName) => {
    try {
      await userAPI.changeRole(id, roleName)
      await load()
      showToast('Role updated successfully', 'success')
    } catch (err) {
      showToast('Failed to change role', 'error')
    }
  }

  const handleEdit = (u) => {
    setForm({
      name: u.name,
      email: u.email,
      password: '',
      roleName: u.roleName?.toUpperCase() || 'VIEWER',
      siteId: u.siteId || ''
    })
    setEditId(u.userId)
    setError('')
    setShowForm(true)
  }

  const handleOpenAdd = () => {
    setForm(EMPTY)
    setEditId(null)
    setError('')
    setShowForm(true)
  }

  const handleApprove = async (id) => {
    await userAPI.approve(id)
    await load()
    showToast('Account approved — user can now login', 'success')
  }

  const handleReject = async (id, name) => {
    if (!window.confirm(`Reject account request from "${name}"?`)) return
    await userAPI.reject(id)
    await load()
    showToast(`Account request from "${name}" rejected`, 'info')
  }

  // My own profile (current logged-in user)
  const myProfile = users.find(u => u.email === user?.email)

  return (
    <div className="users-page fade-in">

      {/* Header */}
      <div className="page-header">
        <div>
          <h2 className="page-h2">User Management</h2>
          <p className="page-desc">{users.length} users in the system</p>
        </div>
        <div style={{display:'flex', gap:'10px', alignItems:'center', flexWrap:'wrap'}}>
          {isSuperAdmin && (
            <select
              className="user-search-input"
              style={{width:'180px', cursor:'pointer'}}
              value={siteFilter}
              onChange={e => setSiteFilter(e.target.value)}
            >
              <option value="">All Sites</option>
              {sites.map(s => (
                <option key={s.siteId} value={s.siteId}>{s.name}</option>
              ))}
            </select>
          )}
          <select
            className="user-search-input"
            style={{width:'150px', cursor:'pointer'}}
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            {roles.filter(r => isSuperAdmin || r.roleName !== 'SUPER_ADMIN').map(r => (
              <option key={r.roleId} value={r.roleName}>{r.roleName}</option>
            ))}
          </select>
          <input
            className="user-search-input"
            type="text"
            placeholder="Search by name..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {isAdmin && (
            <button className="primary-btn" onClick={handleOpenAdd}>
              + Add User
            </button>
          )}
        </div>
      </div>

      {/* My Profile Card */}
      {myProfile && (
        <div className="my-profile-card">
          <div className="mp-label">MY PROFILE</div>
          <div className="mp-content">
            <UserAvatar name={myProfile.name} email={myProfile.email} roleName={myProfile.roleName} size={56} />
            <div className="mp-info">
              <div className="mp-name">{myProfile.name}</div>
              <div className="mp-email">{myProfile.email}</div>
              <span className={`user-role role-${myProfile.roleName?.toLowerCase()}`}>{myProfile.roleName}</span>
            </div>
            {isAdmin && (
              <button className="mp-edit-btn" onClick={() => handleEdit(myProfile)}>
                ✎ Edit Profile
              </button>
            )}
          </div>
        </div>
      )}

      {/* Add/Edit Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span>{editId ? 'EDIT USER' : 'ADD NEW USER'}</span>
              <button onClick={() => setShowForm(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label>FULL NAME</label>
                <input
                  value={form.name}
                  onChange={e => setForm(p => ({...p, name: e.target.value}))}
                  required
                  placeholder="John Operator"
                />
              </div>
              <div className="form-group">
                <label>EMAIL ADDRESS</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={e => setForm(p => ({...p, email: e.target.value}))}
                  required
                  placeholder="user@facility.com"
                />
              </div>
              {/* Password field — only shown when creating a new user, not when editing */}
              {!editId && (
                <div className="form-group">
                  <label>PASSWORD</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={e => setForm(p => ({...p, password: e.target.value}))}
                    placeholder="••••••••"
                    required
                  />
                  {/* Password validation checklist */}
                  {(form.password.length > 0) && (
                    <div className="pw-checklist-admin">
                      {PASSWORD_RULES.map(rule => {
                        const valid = rule.test(form.password)
                        return (
                          <div key={rule.id} className={`pw-rule-admin ${valid ? 'pw-ok' : 'pw-fail'}`}>
                            <span>{valid ? '✓' : '○'}</span>
                            <span>{rule.label}</span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
              <div className="form-group">
                <label>ROLE</label>
                <select value={form.roleName} onChange={e => setForm(p => ({...p, roleName: e.target.value}))}>
                  {availableRoles(roles).map(r => (
                    <option key={r.roleId} value={r.roleName?.toUpperCase()}>{r.roleName?.toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>SITE</label>
                <select value={form.siteId} onChange={e => setForm(p => ({...p, siteId: e.target.value ? Number(e.target.value) : ''}))}>
                  <option value="">-- No site --</option>
                  {sites.map(s => (
                    <option key={s.siteId} value={s.siteId}>{s.name}</option>
                  ))}
                </select>
              </div>
              {error && <div className="form-error">{error}</div>}
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="primary-btn">{editId ? 'Save Changes' : 'Create User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile detail modal */}
      {selectedProfile && (
        <div className="modal-overlay" onClick={() => setSelectedProfile(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span>USER PROFILE</span>
              <button onClick={() => setSelectedProfile(null)}>✕</button>
            </div>
            <div className="profile-detail">
              <UserAvatar name={selectedProfile.name} email={selectedProfile.email} roleName={selectedProfile.roleName} size={80} />
              <div className="pd-name">{selectedProfile.name}</div>
              <div className="pd-email">{selectedProfile.email}</div>
              <span className={`user-role role-${selectedProfile.roleName?.toLowerCase()}`} style={{fontSize:'14px', padding:'4px 14px'}}>
                {selectedProfile.roleName}
              </span>
              <div className="pd-id">User ID: #{selectedProfile.userId}</div>
              {isAdmin && (
                <div className="pd-actions">
                  {canEditUser(selectedProfile) && (
                    <div className="pd-role-change">
                      <label>CHANGE ROLE</label>
                      <select
                        value={selectedProfile.roleName}
                        onChange={async e => {
                          await handleRoleChange(selectedProfile.userId, e.target.value)
                          setSelectedProfile(prev => ({...prev, roleName: e.target.value}))
                        }}
                        className="role-select-lg"
                      >
                        {availableRoles(roles).map(r => <option key={r.roleId} value={r.roleName}>{r.roleName}</option>)}
                      </select>
                    </div>
                  )}
                  {canEditUser(selectedProfile) ? (
                    <>
                      <button className="primary-btn" onClick={() => { setSelectedProfile(null); handleEdit(selectedProfile) }}>
                        ✎ Edit User
                      </button>
                      <button className="danger-btn" onClick={() => { setSelectedProfile(null); handleDelete(selectedProfile.userId, selectedProfile.name) }}>
                        🗑 Delete User
                      </button>
                    </>
                  ) : (
                    <div style={{color:'var(--text-muted)', fontSize:'12px', textAlign:'center', padding:'8px'}}>
                      Only Super Admin can modify this account.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Users list */}
      {loading ? (
        <div className="page-loading">Loading users...</div>
      ) : (
        <div className="users-section">
          <div className="users-section-title">ALL USERS ({users
            .filter(u => !siteFilter || String(u.siteId) === String(siteFilter))
            .filter(u => !roleFilter || u.roleName?.toUpperCase() === roleFilter.toUpperCase())
            .filter(u => !searchQuery || u.name?.toLowerCase().includes(searchQuery.toLowerCase()) || u.email?.toLowerCase().includes(searchQuery.toLowerCase()))
            .length})</div>
          <div className="users-grid">
            {users
              .filter(u => !siteFilter || String(u.siteId) === String(siteFilter))
              .filter(u => !roleFilter || u.roleName?.toUpperCase() === roleFilter.toUpperCase())
              .filter(u => !searchQuery || u.name?.toLowerCase().includes(searchQuery.toLowerCase()) || u.email?.toLowerCase().includes(searchQuery.toLowerCase()))
              .map(u => {
              const isMe = u.email === user?.email
              return (
                <div
                  key={u.userId}
                  className={`user-card ${isMe ? 'user-card-me' : ''}`}
                  onClick={() => setSelectedProfile(u)}
                >
                  <div style={{position:'relative', flexShrink:0}}>
                    <UserAvatar name={u.name} email={u.email} roleName={u.roleName} size={46} />
                    {isMe && <span className="me-badge">ME</span>}
                  </div>
                  <div className="user-card-info">
                    <div className="user-card-name">
                      {u.name}
                      {u.locked && <span style={{marginLeft:'8px', fontSize:'10px', background:'#FEE2E2', color:'#DC2626', padding:'2px 6px', borderRadius:'4px', fontWeight:700}}>🔒 LOCKED</span>}
                    </div>
                    <div className="user-card-email">{u.email}</div>
                    <div style={{display:'flex', gap:'6px', alignItems:'center', flexWrap:'wrap'}}>
                      <span className={`user-role role-${u.roleName?.toLowerCase()}`}>{u.roleName}</span>
                      {u.siteName && <span className="user-site-badge">🏭 {u.siteName}</span>}
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="user-card-actions" onClick={e => e.stopPropagation()}>
                      {u.locked && (
                        <button className="action-btn" style={{color:'#DC2626', border:'1px solid #FECACA', background:'#FEF2F2'}}
                          onClick={async () => { await userAPI.unlock(u.userId); await load(); showToast(`${u.name} unlocked`, 'success') }}
                          title="Unlock account">
                          🔓
                        </button>
                      )}
                      <select
                        value={u.roleName}
                        onChange={e => handleRoleChange(u.userId, e.target.value)}
                        className="role-select"
                        title="Change role"
                        disabled={!canEditUser(u)}
                      >
                        {availableRoles(roles).map(r => <option key={r.roleId} value={r.roleName}>{r.roleName}</option>)}
                      </select>
                      <button className="action-btn" onClick={() => handleEdit(u)} title="Edit" disabled={!canEditUser(u)}>✎</button>
                      <button className="action-btn danger" onClick={() => handleDelete(u.userId, u.name)} title="Delete" disabled={!canEditUser(u)}>🗑</button>
                    </div>
                  )}
                  <div className="user-card-view">View Profile →</div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
