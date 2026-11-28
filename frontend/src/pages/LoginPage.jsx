import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import './LoginPage.css'

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [activeSessionError, setActiveSessionError] = useState('')
  const [forceLogin, setForceLogin] = useState(false)
  const [otpStep, setOtpStep] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setActiveSessionError('')
    setLoading(true)
    try {
      const res = await authAPI.login({ ...form, forceLogin })
      // If token is null → OTP step required
      if (!res.data.token) {
        setOtpStep(true)
        setResendCooldown(60)
        setError('')
      } else {
        login(res.data.token, {
          name: res.data.name, email: res.data.email, role: res.data.role,
          siteId: res.data.siteId, siteName: res.data.siteName
        })
        navigate('/sites')
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Invalid email or password'
      if (msg.startsWith('ACTIVE_SESSION:')) {
        setActiveSessionError(msg.replace('ACTIVE_SESSION:', ''))
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
      setForceLogin(false)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await authAPI.verifyOtp({ email: form.email, otp: otpCode, forceLogin: 'false' })
      if (res.data.token) {
        login(res.data.token, {
          name: res.data.name, email: res.data.email, role: res.data.role,
          siteId: res.data.siteId, siteName: res.data.siteName
        })
        navigate('/sites')
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid code')
    } finally {
      setLoading(false)
    }
  }

  const handleForceLogin = async () => {
    setForceLogin(true)
    setActiveSessionError('')
    setLoading(true)
    try {
      const res = await authAPI.login({ ...form, forceLogin: true })
      if (!res.data.token) {
        setOtpStep(true)
        setResendCooldown(60)
      } else {
        login(res.data.token, {
          name: res.data.name, email: res.data.email, role: res.data.role,
          siteId: res.data.siteId, siteName: res.data.siteName
        })
        navigate('/sites')
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed')
    } finally {
      setLoading(false)
      setForceLogin(false)
    }
  }

  const handleResendOtp = async () => {
    try {
      await authAPI.resendOtp({ email: form.email })
      setResendCooldown(60)
      setError('')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to resend code')
    }
  }

  // Countdown timer for resend button
  React.useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setTimeout(() => setResendCooldown(c => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendCooldown])

  return (
    <div className="lp-root">
      {/* Full-screen background image */}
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

      {/* Floating login card — right side */}
      <div className="lp-card-wrap">
        <div className="lp-card">
          <div className="lp-logo">
            <img src="/AMILCAR.png" alt="Amilcar Petroleum Operations" className="lp-logo-img" />
          </div>
          <p className="lp-subtitle">Industrial Risk Management System</p>

          {!otpStep ? (
          <form onSubmit={handleSubmit} className="lp-form">
            <div className="lp-group">
              <label className="lp-label">EMAIL ADDRESS</label>
              <input
                className="lp-input"
                type="email"
                placeholder="operator@facility.com"
                value={form.email}
                onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                required
              />
            </div>
            <div className="lp-group">
              <label className="lp-label">PASSWORD</label>
              <div className="lp-input-wrap">
                <input
                  className="lp-input lp-input-pw"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  required
                />
                <button type="button" className="lp-eye-btn" onClick={() => setShowPassword(p => !p)}>
                  {showPassword ? '◡' : '👁'}
                </button>
              </div>
            </div>

            {error && <div className="lp-error">{error}</div>}

            {activeSessionError && (
              <div className="lp-session-warning">
                <div className="lp-session-icon">⚠️</div>
                <div className="lp-session-text">{activeSessionError}</div>
                <button type="button" className="lp-session-btn" onClick={handleForceLogin} disabled={loading}>
                  {loading ? 'Connecting...' : 'Continue & Disconnect Other'}
                </button>
              </div>
            )}

            <button type="submit" className="lp-btn" disabled={loading}>
              {loading ? 'AUTHENTICATING...' : 'ACCESS SYSTEM'}
            </button>
          </form>
          ) : (
          <form onSubmit={handleVerifyOtp} className="lp-form">
            <div className="lp-otp-header">
              <div className="lp-otp-icon">📧</div>
              <div className="lp-otp-title">Check your email</div>
              <div className="lp-otp-desc">We sent a 6-digit code to <strong>{form.email}</strong></div>
            </div>
            <div className="lp-group">
              <label className="lp-label">VERIFICATION CODE</label>
              <input
                className="lp-input lp-otp-input"
                type="text"
                placeholder="000000"
                maxLength={6}
                value={otpCode}
                onChange={e => setOtpCode(e.target.value.replace(/\D/g, ''))}
                autoFocus
                required
              />
            </div>
            {error && <div className="lp-error">{error}</div>}
            <button type="submit" className="lp-btn" disabled={loading || otpCode.length !== 6}>
              {loading ? 'VERIFYING...' : 'VERIFY & LOGIN'}
            </button>
            <div className="lp-otp-actions">
              <button type="button" className="lp-resend-btn" onClick={handleResendOtp} disabled={resendCooldown > 0}>
                {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend code'}
              </button>
              <button type="button" className="lp-link lp-back-btn" onClick={() => { setOtpStep(false); setOtpCode(''); setError('') }}>
                ← Back to login
              </button>
            </div>
          </form>
          )}

          <div className="lp-links">
            <Link to="/forgot-password" className="lp-link">Forgot password?</Link>
            <Link to="/register" className="lp-link">Create account</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
