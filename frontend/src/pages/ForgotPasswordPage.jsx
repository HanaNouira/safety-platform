import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { authAPI } from '../services/api'
import './LoginPage.css'

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [token, setToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleForgot = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const res = await authAPI.forgotPassword({ email })
      setMessage(res.data)
      setStep(2)
    } catch (err) {
      setError(err.response?.data?.error || 'Email not found')
    } finally { setLoading(false) }
  }

  const handleReset = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const res = await authAPI.resetPassword({ token, newPassword })
      setMessage(res.data)
      setStep(3)
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid or expired token')
    } finally { setLoading(false) }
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
          <p className="lp-subtitle">PASSWORD RECOVERY</p>

          {step === 1 && (
            <form onSubmit={handleForgot} className="lp-form">
              <div className="lp-group">
                <label className="lp-label">YOUR EMAIL ADDRESS</label>
                <input className="lp-input" type="email" placeholder="operator@facility.com"
                  value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              {error && <div className="lp-error">{error}</div>}
              <button type="submit" className="lp-btn" disabled={loading}>
                {loading ? 'SENDING...' : 'SEND RESET TOKEN'}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleReset} className="lp-form">
              {message && (
                <div style={{background:'rgba(34,197,94,0.12)', border:'1px solid rgba(34,197,94,0.3)',
                  borderRadius:'8px', padding:'10px 14px', color:'#86EFAC', fontSize:'12px'}}>
                  {message}
                </div>
              )}
              <div className="lp-group">
                <label className="lp-label">RESET TOKEN</label>
                <input className="lp-input" placeholder="Paste token here" value={token}
                  onChange={e => setToken(e.target.value)} required />
              </div>
              <div className="lp-group">
                <label className="lp-label">NEW PASSWORD</label>
                <input className="lp-input" type="password" placeholder="••••••••" value={newPassword}
                  onChange={e => setNewPassword(e.target.value)} required />
              </div>
              {error && <div className="lp-error">{error}</div>}
              <button type="submit" className="lp-btn" disabled={loading}>
                {loading ? 'RESETTING...' : 'RESET PASSWORD'}
              </button>
            </form>
          )}

          {step === 3 && (
            <div className="lp-form">
              <div style={{background:'rgba(34,197,94,0.12)', border:'1px solid rgba(34,197,94,0.3)',
                borderRadius:'8px', padding:'10px 14px', color:'#86EFAC', fontSize:'13px'}}>
                {message}
              </div>
              <Link to="/login" className="lp-btn"
                style={{textAlign:'center', textDecoration:'none', display:'block', marginTop:'8px'}}>
                BACK TO LOGIN
              </Link>
            </div>
          )}

          <div className="lp-links">
            <Link to="/login" className="lp-link">← Back to login</Link>
            <span />
          </div>
        </div>
      </div>
    </div>
  )
}
