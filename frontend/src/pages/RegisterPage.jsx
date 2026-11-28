import React, { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { authAPI, siteAPI } from '../services/api'
import './LoginPage.css'

// Password validation rules
const PASSWORD_RULES = [
  { id: 'length',   label: 'At least 8 characters',        test: p => p.length >= 8 },
  { id: 'upper',    label: 'At least one uppercase letter', test: p => /[A-Z]/.test(p) },
  { id: 'lower',    label: 'At least one lowercase letter', test: p => /[a-z]/.test(p) },
  { id: 'digit',    label: 'At least one number',           test: p => /[0-9]/.test(p) },
  { id: 'special',  label: 'At least one special character (@$!%*?&...)', test: p => /[^A-Za-z0-9]/.test(p) },
]

function validatePassword(password) {
  return PASSWORD_RULES.map(rule => ({ ...rule, valid: rule.test(password) }))
}

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', roleName: 'VIEWER', siteId: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [passwordTouched, setPasswordTouched] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [sites, setSites] = useState([])

  useEffect(() => {
    siteAPI.getAll().then(res => setSites(res.data)).catch(() => {})
  }, [])

  const passwordChecks = useMemo(() => validatePassword(form.password), [form.password])
  const passwordValid = passwordChecks.every(r => r.valid)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Frontend validation
    if (!passwordValid) {
      setPasswordTouched(true)
      setError('Password does not meet the required conditions.')
      return
    }

    setLoading(true)
    try {
      const submitData = { ...form, siteId: form.siteId || null }
      await authAPI.register(submitData)
      setSuccess(true)
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="lp-root lp-root-center">
      <img src="/bannier-oil-gaz.jpg" alt="" className="lp-bg-img" />
      <div className="lp-bg-overlay" />

      {/* Left text overlay */}
      <div className="lp-left-content">
        <div className="lp-badge">HSSE PLATFORM</div>
        <h1 className="lp-left-title">Industrial Risk<br />Management System</h1>
        <p className="lp-left-slogan">
          At APO, <span className="lp-accent">safety is not just a priority</span> —<br />
          it's a <span className="lp-accent">core value.</span>
        </p>
        <p className="lp-left-caption">
          Protecting people, assets, and operations<br />
          through intelligent risk management.
        </p>
      </div>

      {/* Centered card */}
      <div className="lp-card-wrap lp-card-center">
        <div className="lp-card login-fade-in">
          <div className="lp-logo">
            <img src="/AMILCAR.png" alt="Amilcar Petroleum Operations" className="lp-logo-img" />
          </div>
          <p className="lp-subtitle">CREATE NEW ACCOUNT</p>

          {success ? (
            <div style={{textAlign:'center', padding:'16px 0'}}>
              <div style={{fontSize:'40px', marginBottom:'12px'}}>⏳</div>
              <div style={{color:'#FCD34D', fontSize:'16px', fontWeight:700, marginBottom:'10px'}}>
                Request Submitted!
              </div>
              <div style={{color:'rgba(255,255,255,0.55)', fontSize:'13px', lineHeight:'1.7', marginBottom:'20px'}}>
                Your account request has been sent to the admin.<br/>
                You can login once your account is approved.
              </div>
              <Link to="/login" className="lp-btn" style={{textDecoration:'none', display:'block', textAlign:'center'}}>
                Back to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="lp-form">
              <div className="lp-group">
                <label className="lp-label">FULL NAME</label>
                <input className="lp-input" placeholder="John Operator" value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
              </div>
              <div className="lp-group">
                <label className="lp-label">EMAIL ADDRESS</label>
                <input className="lp-input" type="email" placeholder="operator@facility.com" value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
              </div>

              {/* Password field with validation */}
              <div className="lp-group">
                <label className="lp-label">PASSWORD</label>
                <div className="lp-input-wrap">
                  <input
                    className={`lp-input lp-input-pw ${passwordTouched && !passwordValid ? 'lp-input-error' : passwordTouched && passwordValid ? 'lp-input-success' : ''}`}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password123!"
                    value={form.password}
                    onChange={e => {
                      setForm(p => ({ ...p, password: e.target.value }))
                      setPasswordTouched(true)
                    }}
                    required
                  />
                  <button type="button" className="lp-eye-btn" onClick={() => setShowPassword(p => !p)}>
                    {showPassword ? '◡' : '👁'}
                  </button>
                </div>

                {/* Password strength checklist */}
                {(passwordTouched || form.password.length > 0) && (
                  <div className="pw-checklist">
                    {passwordChecks.map(rule => (
                      <div key={rule.id} className={`pw-rule ${rule.valid ? 'pw-rule-ok' : 'pw-rule-fail'}`}>
                        <span className="pw-rule-icon">{rule.valid ? '✓' : '○'}</span>
                        <span>{rule.label}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Site selection */}
              <div className="lp-group">
                <label className="lp-label">SITE</label>
                <select className="lp-input" value={form.siteId}
                  onChange={e => setForm(p => ({ ...p, siteId: e.target.value ? Number(e.target.value) : '' }))} required>
                  <option value="">-- Select your site --</option>
                  {sites.map(s => (
                    <option key={s.siteId} value={s.siteId}>{s.name}</option>
                  ))}
                </select>
              </div>

              {error && <div className="lp-error">{error}</div>}
              <button type="submit" className="lp-btn" disabled={loading}>
                {loading ? 'SENDING REQUEST...' : 'REQUEST ACCOUNT'}
              </button>
            </form>
          )}

          <div className="lp-links">
            <span />
            <Link to="/login" className="lp-link">Already have an account?</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
