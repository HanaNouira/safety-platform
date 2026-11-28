import React, { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import './LandingPage.css'

const features = [
  {
    icon: '◈',
    color: 'var(--accent-blue)',
    title: 'Bowtie Risk Analysis',
    desc: 'Visualize hazards, barriers, and consequences in an interactive Bowtie diagram centered on the LOPC top event.'
  },
  {
    icon: '✓',
    color: 'var(--accent-green)',
    title: 'Checklist Management',
    desc: 'Dynamic safety checklists linked to each barrier. Track verification progress in real time.'
  },
  {
    icon: '⚠',
    color: 'var(--accent-orange)',
    title: 'Deviation Reports',
    desc: 'Report and track barrier deviations instantly. Link each deviation to its barrier and risk level.'
  },
  {
    icon: '⬢',
    color: 'var(--accent-blue)',
    title: 'Barrier Tracking',
    desc: 'Monitor the status of all safety barriers — Effective, Degraded, or Failed — with color-coded indicators.'
  },
  {
    icon: '◉',
    color: 'var(--accent-yellow)',
    title: 'User Management',
    desc: 'Role-based access control with Admin, Responsible, and Viewer roles. Full audit trail.'
  },
  {
    icon: '⬡',
    color: '#a855f7',
    title: 'AI Risk Assistant',
    desc: 'Integrated AI chatbot to analyze risk levels, explain barrier statuses, and provide safety recommendations.'
  },
]

const roles = [
  {
    icon: '🛡',
    role: 'Admin',
    color: 'var(--accent-red)',
    desc: 'Full system control. Manage users, barriers, checklists, and all platform configurations.',
    perms: ['Manage all users', 'Add / edit / delete barriers', 'Full checklist control', 'View all reports']
  },
  {
    icon: '⚙',
    role: 'Responsible',
    color: 'var(--accent-orange)',
    desc: 'Operational safety role. Validate checklists, manage barriers, and run AI risk analyses.',
    perms: ['Validate checklists', 'View cumulative risk diagram', 'Manage barriers', 'AI risk analysis']
  },
  {
    icon: '👁',
    role: 'Viewer',
    color: 'var(--accent-blue)',
    desc: 'Read-only access to dashboards, Bowtie diagrams, and safety reports.',
    perms: ['View Bowtie diagram', 'View checklists', 'View reports', 'Read-only access']
  },
]

const stats = [
  { value: '27', label: 'Safety Barriers', color: 'var(--accent-blue)' },
  { value: '100%', label: 'LOPC Coverage', color: 'var(--accent-green)' },
  { value: '3', label: 'User Roles', color: 'var(--accent-orange)' },
  { value: '0', label: 'Incidents Target', color: 'var(--accent-red)' },
]

export default function LandingPage() {
  const navigate = useNavigate()
  const featuresRef = useRef(null)

  const scrollToFeatures = () => {
    featuresRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="landing">

      {/* ── Navbar ── */}
      <nav className="landing-nav">
        <div className="nav-logo">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
          <span>SAFE<span>GUARD</span></span>
        </div>
        <div className="nav-links">
          <button onClick={scrollToFeatures}>Features</button>
          <button onClick={() => document.getElementById('roles').scrollIntoView({behavior:'smooth'})}>Roles</button>
          <button onClick={() => navigate('/login')} className="nav-login">Login</button>
          <button onClick={() => navigate('/register')} className="nav-cta">Get Started</button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="hero">
        <div className="hero-bg">
          <div className="hero-grid"/>
          <div className="hero-glow hero-glow-1"/>
          <div className="hero-glow hero-glow-2"/>
          <div className="hero-scanline"/>
        </div>

        <div className="hero-content">
          <div className="hero-badge">
            <span className="hero-badge-dot"/>
            Industrial Safety Management Platform
          </div>

          <h1 className="hero-title">
            Ensure Safety.<br/>
            <span className="hero-title-accent">Manage Risks.</span><br/>
            Prevent Incidents.
          </h1>

          <p className="hero-desc">
            A professional risk management system based on the <strong>Bowtie methodology</strong>.
            Monitor barriers, validate checklists, and track deviations — all in one platform.
          </p>

          <div className="hero-actions">
            <button className="hero-btn-primary" onClick={() => navigate('/register')}>
              Get Started →
            </button>
            <button className="hero-btn-secondary" onClick={() => navigate('/login')}>
              Access Dashboard
            </button>
          </div>

          {/* Stats */}
          <div className="hero-stats">
            {stats.map((s, i) => (
              <div key={i} className="hero-stat">
                <span className="hero-stat-val" style={{color: s.color}}>{s.value}</span>
                <span className="hero-stat-label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bowtie visual */}
        <div className="hero-visual">
          <div className="bowtie-preview">
            <div className="bp-left">
              {['Seals', 'Permit To Work', 'Inspection', 'Control Loops', 'Trip Systems'].map((b, i) => (
                <div key={i} className="bp-barrier bp-prev" style={{animationDelay:`${i*0.1}s`}}>{b}</div>
              ))}
            </div>
            <div className="bp-center">
              <div className="bp-lopc">
                <span>LoPC</span>
              </div>
            </div>
            <div className="bp-right">
              {['Fire & Gas', 'Shutdown', 'Emergency', 'Fire Fighting', 'Facility Siting'].map((b, i) => (
                <div key={i} className="bp-barrier bp-mit" style={{animationDelay:`${i*0.1}s`}}>{b}</div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="section features-section" ref={featuresRef}>
        <div className="section-header">
          <span className="section-tag">CAPABILITIES</span>
          <h2>Everything you need to manage safety</h2>
          <p>A complete toolkit for industrial risk management based on the Bowtie methodology.</p>
        </div>
        <div className="features-grid">
          {features.map((f, i) => (
            <div key={i} className="feature-card" style={{'--fc': f.color}}>
              <div className="feature-icon" style={{color: f.color}}>{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Safety Highlight ── */}
      <section className="section safety-section">
        <div className="safety-content">
          <div className="safety-text">
            <span className="section-tag">LOPC METHODOLOGY</span>
            <h2>Built around the Bowtie Model</h2>
            <p>
              The Bowtie method is the industry standard for visualizing and managing risks.
              APO puts <strong>Loss Of Primary Containment (LOPC)</strong> at the center,
              with preventive barriers on the left and mitigation barriers on the right.
            </p>
            <div className="safety-points">
              <div className="safety-point">
                <span style={{color:'var(--accent-green)'}}>✓</span>
                <span>Preventive barriers stop incidents before they happen</span>
              </div>
              <div className="safety-point">
                <span style={{color:'var(--accent-orange)'}}>⚠</span>
                <span>Mitigation barriers reduce consequences after an event</span>
              </div>
              <div className="safety-point">
                <span style={{color:'var(--accent-red)'}}>◈</span>
                <span>Real-time monitoring of barrier effectiveness</span>
              </div>
              <div className="safety-point">
                <span style={{color:'var(--accent-blue)'}}>⬢</span>
                <span>Instant deviation reporting when barriers degrade</span>
              </div>
            </div>
          </div>
          <div className="safety-visual">
            <div className="risk-matrix">
              <div className="rm-title">RISK MATRIX</div>
              <div className="rm-grid">
                {[
                  ['#ff2d2d','#ff2d2d','#ff2d2d','#ff2d2d','#ff2d2d'],
                  ['#ff8c00','#ff2d2d','#ff2d2d','#ff2d2d','#ff2d2d'],
                  ['#ffd600','#ff8c00','#ff2d2d','#ff2d2d','#ff2d2d'],
                  ['#00e676','#ffd600','#ff8c00','#ff2d2d','#ff2d2d'],
                  ['#00e676','#00e676','#ffd600','#ff8c00','#ff2d2d'],
                ].map((row, ri) => row.map((color, ci) => (
                  <div key={`${ri}-${ci}`} className="rm-cell" style={{background: color + '33', border: `1px solid ${color}55`}}/>
                )))}
              </div>
              <div className="rm-labels">
                <span>← PROBABILITY →</span>
                <span>↑ SEVERITY ↑</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Roles ── */}
      <section className="section roles-section" id="roles">
        <div className="section-header">
          <span className="section-tag">ACCESS CONTROL</span>
          <h2>Role-Based Access</h2>
          <p>Three distinct roles ensure the right people have the right access.</p>
        </div>
        <div className="roles-grid">
          {roles.map((r, i) => (
            <div key={i} className="role-card" style={{'--rc': r.color}}>
              <div className="role-icon">{r.icon}</div>
              <h3 style={{color: r.color}}>{r.role}</h3>
              <p>{r.desc}</p>
              <ul className="role-perms">
                {r.perms.map((p, j) => (
                  <li key={j}><span style={{color: r.color}}>✓</span> {p}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="section cta-section">
        <div className="cta-box">
          <div className="cta-glow"/>
          <h2>Ready to take control of your safety?</h2>
          <p>Join APO and start managing risks with confidence.</p>
          <div className="cta-actions">
            <button className="hero-btn-primary" onClick={() => navigate('/register')}>
              Create Account →
            </button>
            <button className="hero-btn-secondary" onClick={() => navigate('/login')}>
              Sign In
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="landing-footer">
        <div className="footer-logo">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
          <span>SAFE<span>GUARD</span></span>
        </div>
        <p className="footer-desc">Industrial Safety Management System — Bowtie Methodology</p>
        <p className="footer-copy">© 2026 APO. Final Year Project — Safety Risk Management.</p>
      </footer>
    </div>
  )
}
