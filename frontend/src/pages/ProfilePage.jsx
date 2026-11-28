import React, { useState, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { userAPI } from '../services/api'
import './ProfilePage.css'

const ROLE_COLOR = {
  ADMIN: 'var(--accent-red)',
  RESPONSIBLE: 'var(--accent-orange)',
  VIEWER: 'var(--accent-blue)'
}

const ROLE_PERMISSIONS = {
  ADMIN: ['Full system access', 'Manage all users', 'Add/edit/delete barriers', 'Full checklist control', 'View cumulative risk diagram', 'Change user roles'],
  SUPER_ADMIN: ['Full system access', 'Manage all users', 'Add/edit/delete barriers', 'Full checklist control', 'View cumulative risk diagram', 'Change user roles', 'View audit log', 'Monitor all user activity'],
  RESPONSIBLE: ['Validate checklists', 'View cumulative risk diagram', 'Manage barriers', 'AI risk analysis'],
  VIEWER: ['View Bowtie diagram', 'View checklists (read-only)', 'View cumulative risk diagram', 'Read-only access']
}

export default function ProfilePage() {
  const { user, login, getEffectiveSiteName } = useAuth()
  const role = user?.role?.toUpperCase()
  const color = ROLE_COLOR[role] || 'var(--accent-blue)'
  const permissions = ROLE_PERMISSIONS[role] || []
  const fileInputRef = useRef(null)

  // Load saved photo from localStorage
  const photoKey = `profile_photo_${user?.email}`
  const [photo, setPhoto] = useState(() => localStorage.getItem(photoKey) || null)

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ name: user?.name || '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [userId, setUserId] = useState(null)

  React.useEffect(() => {
    userAPI.getAll().then(res => {
      const me = res.data.find(u => u.email === user?.email)
      if (me) setUserId(me.userId)
    }).catch(() => {})
  }, [user])

  // Handle photo upload — convert to base64 and save in localStorage
  const handlePhotoChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      alert('Photo must be less than 2MB')
      return
    }
    const reader = new FileReader()
    reader.onload = (ev) => {
      const base64 = ev.target.result
      localStorage.setItem(photoKey, base64)
      setPhoto(base64)
      // Notify sidebar to update immediately
      window.dispatchEvent(new Event('profile-photo-updated'))
    }
    reader.readAsDataURL(file)
  }

  const handleRemovePhoto = () => {
    localStorage.removeItem(photoKey)
    setPhoto(null)
    // Notify sidebar to update immediately
    window.dispatchEvent(new Event('profile-photo-updated'))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setError(''); setSuccess('')
    if (form.password && form.password !== form.confirmPassword) {
      setError('Passwords do not match'); return
    }
    if (form.password && form.password.length < 6) {
      setError('Password must be at least 6 characters'); return
    }
    setSaving(true)
    try {
      const updateData = {
        name: form.name,
        email: user.email,
        password: form.password || '',
        roleName: role
      }
      await userAPI.update(userId, updateData)
      login(localStorage.getItem('token'), { ...user, name: form.name })
      setSuccess('Profile updated successfully!')
      setEditing(false)
      setForm(p => ({ ...p, password: '', confirmPassword: '' }))
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="profile-page fade-in">

      {/* Profile card */}
      <div className="profile-card">
        <div className="profile-avatar-wrap">
          {photo ? (
            <img src={photo} alt="Profile" className="profile-avatar-img" />
          ) : (
            <div className="profile-avatar" style={{background: `linear-gradient(135deg, ${color}, #0a0e1a)`}}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
          )}
          <div className="profile-avatar-ring" style={{borderColor: color}} />

          {/* Upload button overlay */}
          <button className="photo-upload-btn" onClick={() => fileInputRef.current.click()} title="Change photo">
            📷
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{display:'none'}}
            onChange={handlePhotoChange}
          />
        </div>

        <div className="profile-info">
          <h2 className="profile-name">{user?.name}</h2>
          <p className="profile-email">{user?.email}</p>
          <span className={`user-role role-${role?.toLowerCase()}`} style={{fontSize:'13px', padding:'4px 14px'}}>
            {role}
          </span>
        </div>

        {!editing && (
          <div className="profile-card-actions">
            <button className="profile-edit-btn" onClick={() => setEditing(true)}>
              ✎ Edit Profile
            </button>
            {photo && (
              <button className="profile-remove-photo-btn" onClick={handleRemovePhoto}>
                🗑 Remove Photo
              </button>
            )}
          </div>
        )}
      </div>

      {/* Edit form */}
      {editing && (
        <div className="profile-edit-card">
          <div className="pec-header">
            <span>EDIT PROFILE</span>
            <button onClick={() => { setEditing(false); setError(''); setSuccess('') }}>✕ Cancel</button>
          </div>
          <form onSubmit={handleSave} className="pec-form">
            <div className="form-group">
              <label>FULL NAME</label>
              <input
                value={form.name}
                onChange={e => setForm(p => ({...p, name: e.target.value}))}
                required
                placeholder="Your name"
              />
            </div>
            <div className="form-group">
              <label>EMAIL ADDRESS</label>
              <input value={user?.email} disabled className="input-disabled" />
              <span className="input-hint">Email cannot be changed</span>
            </div>
            <div className="form-group">
              <label>NEW PASSWORD <span style={{color:'var(--text-muted)', fontWeight:'normal'}}>(leave blank to keep current)</span></label>
              <div style={{position:'relative', display:'flex', alignItems:'center'}}>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm(p => ({...p, password: e.target.value}))}
                  placeholder="••••••••"
                  style={{width:'100%', paddingRight:'40px'}}
                />
                <button type="button" onClick={() => setShowPw(p => !p)} style={{position:'absolute', right:'10px', background:'none', border:'none', cursor:'pointer', fontSize:'16px', opacity:0.6}}>
                  {showPw ? '◡' : '👁'}
                </button>
              </div>
            </div>
            {form.password && (
              <div className="form-group">
                <label>CONFIRM NEW PASSWORD</label>
                <div style={{position:'relative', display:'flex', alignItems:'center'}}>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={form.confirmPassword}
                    onChange={e => setForm(p => ({...p, confirmPassword: e.target.value}))}
                    placeholder="••••••••"
                    style={{width:'100%', paddingRight:'40px'}}
                  />
                  <button type="button" onClick={() => setShowPw(p => !p)} style={{position:'absolute', right:'10px', background:'none', border:'none', cursor:'pointer', fontSize:'16px', opacity:0.6}}>
                    {showPw ? '◡' : '👁'}
                  </button>
                </div>
              </div>
            )}
            {error && <div className="pec-error">⚠ {error}</div>}
            {success && <div className="pec-success">✓ {success}</div>}
            <div className="pec-actions">
              <button type="button" className="cancel-btn" onClick={() => { setEditing(false); setError('') }}>Cancel</button>
              <button type="submit" className="primary-btn" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {success && !editing && (
        <div className="pec-success" style={{padding:'12px 16px', borderRadius:'8px'}}>✓ {success}</div>
      )}

      {/* Permissions */}
      <div className="profile-permissions">
        <div className="pp-title">YOUR PERMISSIONS</div>
        <div className="pp-grid">
          {permissions.map((p, i) => (
            <div key={i} className="pp-item" style={{'--pc': color}}>
              <span style={{color}}>✓</span>
              <span>{p}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Account info */}
      <div className="profile-info-card">
        <div className="pic-title">ACCOUNT INFORMATION</div>
        <div className="pic-rows">
          <div className="pic-row">
            <span>Name</span>
            <span>{user?.name}</span>
          </div>
          <div className="pic-row">
            <span>Email</span>
            <span>{user?.email}</span>
          </div>
          <div className="pic-row">
            <span>Role</span>
            <span style={{color}}>{role}</span>
          </div>
          <div className="pic-row">
            <span>Access Level</span>
            <span style={{color}}>
              {role === 'SUPER_ADMIN' || role === 'ADMIN' ? 'Full Access' : role === 'RESPONSIBLE' ? 'Operational Access' : 'Read-Only Access'} 
            </span>
          </div>
          <div className="pic-row">
            <span>Site</span>
            <span style={{color: 'rgb(26, 45, 90)', fontWeight: 600}}>
              🏭 {user?.siteName || getEffectiveSiteName()}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
