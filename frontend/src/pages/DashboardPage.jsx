import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { barrierAPI, cumulativeAPI } from '../services/api'
import { aiAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import './DashboardPage.css'

const RISK_COLORS = { GREEN: '#00e676', YELLOW: '#ffd600', ORANGE: '#ff8c00', RED: '#ff2d2d', AMBER: '#ff8c00' }
const RAG_COLORS = { GREEN: '#16A34A', AMBER: '#F59E0B', RED: '#DC2626' }
const RAG_BG = { GREEN: '#F0FDF4', AMBER: '#FFFBEB', RED: '#FEF2F2' }
const RAG_BORDER = { GREEN: '#BBF7D0', AMBER: '#FDE68A', RED: '#FECACA' }

export default function DashboardPage() {
  const [barriers, setBarriers] = useState([])
  const [loading, setLoading] = useState(true)
  const [aiUsage, setAiUsage] = useState(null)
  const [sitesSummary, setSitesSummary] = useState([])
  const navigate = useNavigate()
  const { user, getEffectiveSiteId, selectedSiteId, switchSite } = useAuth()

  useEffect(() => {
    const siteId = getEffectiveSiteId()
    barrierAPI.getAll(siteId)
      .then(b => { setBarriers(b.data) })
      .finally(() => setLoading(false))
    // Load AI usage (admin only)
    const r = user?.role?.toUpperCase()
    if (r === 'ADMIN' || r === 'SUPER_ADMIN') {
      aiAPI.getUsage().then(res => setAiUsage(res.data)).catch(() => {})
    }
    // Load multi-site summary
    cumulativeAPI.getSitesSummary().then(res => setSitesSummary(res.data || [])).catch(() => {})
  }, [selectedSiteId])

  const globalRisk = barriers.length > 0
    ? (barriers.reduce((s, b) => s + (b.riskPercentage || 0), 0) / barriers.length).toFixed(1)
    : 0

  const getRiskLevel = (score) => {
    if (score > 60) return { label: 'RED', color: '#DC2626' }
    if (score > 30) return { label: 'AMBER', color: '#F59E0B' }
    return { label: 'GREEN', color: '#16A34A' }
  }

  const role = user?.role?.toUpperCase()
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN'
  const riskLevel = getRiskLevel(globalRisk)

  if (loading) return <div className="page-loading">Loading system data...</div>

  return (
    <div className="dashboard fade-in">
      <div className="dashboard-header">
        <div className="dashboard-welcome">
          <div className="dashboard-welcome-title">Welcome, {user?.name} </div>
          <div className="dashboard-welcome-sub">
            Here is the current state of HSSE performance.
            <span className="dashboard-welcome-time"> · Updated {new Date().toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit', second:'2-digit'})}</span>
          </div>
        </div>
        
      </div>

      {/* KPI Cards — Premium Style */}
      <div className="kpi-grid">
        <div className="kpi-card kpi-card-pro">
          <div className="kpi-pro-left">
            <div className="kpi-pro-icon" style={{background:'#EFF6FF', color:'#2563EB'}}>⬢</div>
          </div>
          <div className="kpi-pro-right">
            <div className="kpi-pro-value">{barriers.length}</div>
            <div className="kpi-pro-label">TOTAL BARRIERS</div>
            <div className="kpi-pro-bar">
              <div className="kpi-pro-bar-fill" style={{width:'100%', background:'#2563EB'}} />
            </div>
          </div>
        </div>
        <div className="kpi-card kpi-card-pro">
          <div className="kpi-pro-left">
            <div className="kpi-pro-icon" style={{background:'#F0FDF4', color:'#16A34A'}}>✓</div>
          </div>
          <div className="kpi-pro-right">
            <div className="kpi-pro-value" style={{color:'var(--accent-green)'}}>
              {barriers.filter(b => b.status === 'EFFECTIVE').length}
            </div>
            <div className="kpi-pro-label">EFFECTIVE</div>
            <div className="kpi-pro-bar">
              <div className="kpi-pro-bar-fill" style={{width: `${barriers.length > 0 ? (barriers.filter(b => b.status === 'EFFECTIVE').length / barriers.length * 100) : 0}%`, background:'#16A34A'}} />
            </div>
          </div>
        </div>
        <div className="kpi-card kpi-card-pro">
          <div className="kpi-pro-left">
            <div className="kpi-pro-icon" style={{background: globalRisk > 60 ? '#FEF2F2' : globalRisk > 30 ? '#FFFBEB' : '#F0FDF4', color: riskLevel.color}}>◈</div>
          </div>
          <div className="kpi-pro-right">
            <div className="kpi-pro-value" style={{color: riskLevel.color}}>{globalRisk}%</div>
            <div className="kpi-pro-label">GLOBAL RISK · <span style={{color: riskLevel.color, fontWeight:700}}>{riskLevel.label}</span></div>
            <div className="kpi-pro-bar">
              <div className="kpi-pro-bar-fill" style={{width: `${Math.min(globalRisk, 100)}%`, background: riskLevel.color}} />
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Site Overview */}
      {sitesSummary.length > 0 && (
        <div className="sites-overview">
          <div className="sites-overview-title">🏭 MULTI-SITE MONITORING</div>
          <div className="sites-grid">
            {sitesSummary.map(site => {
              const pct = site.globalRisk || 0
              // Apply same risk level thresholds as KPI card
              const riskColor = pct > 60 ? '#DC2626' : pct > 30 ? '#F59E0B' : '#16A34A'
              const riskLabel = pct > 60 ? 'RED' : pct > 30 ? 'AMBER' : 'GREEN'
              const color = riskColor
              const siteImages = {
                'HANNIBAL TERMINAL': '/Hannibal Plant.png',
                'HASDRUBAL PLATFORM': '/Hasdrubal Platform.png',
                'HASDRUBAL TERMINAL': '/Hasdrubal Plant.png',
                'GABES LPG STORAGE': '/LPG Gabes.png',
                'MISKAR PLATFORM': '/miskar-.png',
              }
              const bgImage = siteImages[site.siteName] || '/siteimg.png'
              return (
                <div key={site.siteId} className="site-card-pro"
                  onClick={() => { switchSite(site.siteId, site.siteName); navigate('/dashboard') }}>
                  <div className="site-card-left" style={{backgroundImage: `url('${bgImage}')`, '--gauge-color': color}}>
                    <div className="site-card-left-label">◈ {site.siteName.split(' ')[0]}</div>
                    <div className="site-card-gauge-wrap">
                      <svg width="80" height="80" viewBox="0 0 100 100">
                        <path d="M 15 80 A 40 40 0 1 1 85 80" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="8" strokeLinecap="round"/>
                        <path d="M 15 80 A 40 40 0 1 1 85 80" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray="188" strokeDashoffset={`${188 * (1 - pct / 100)}`} style={{filter: `drop-shadow(0 0 4px ${color})`}}/>
                      </svg>
                      <div className="site-card-gauge-center">
                        <span className="site-card-gauge-pct">{pct}%</span>
                        <span className="site-card-gauge-sub">global risk</span>
                      </div>
                    </div>
                    <div className="site-card-left-status" style={{color}}>{riskLabel}</div>
                  </div>
                  <div className="site-card-right">
                    <div className="site-card-right-header">
                      <div>
                        <div className="site-card-right-title">{site.siteName}</div>
                        <div className="site-card-right-sub">Cumulative Risk Status At Site Level</div>
                      </div>
                      <div className={`site-card-pill ${site.hasData ? 'pill-active' : 'pill-none'}`}>
                        {site.hasData ? '● Active' : '○ No Data'}
                      </div>
                    </div>
                    <div className="site-card-tiles">
                      <div className="site-card-tile-group">
                        <div className="site-card-tile">
                          <div className="site-card-tile-icon" style={{background: RAG_BG[site.initialColor], color: RAG_COLORS[site.initialColor]}}>⬢</div>
                          <div><div className="site-card-tile-val" style={{color: RAG_COLORS[site.initialColor]}}>{site.initialColor}</div><div className="site-card-tile-lbl">Initial Risk</div></div>
                        </div>
                        {site.hasData && site.barrierColors && site.barrierColors.length > 0 && (
                          <div className="mini-swiss-row">
                            {site.barrierColors.map((c, i) => (
                              <div key={i} className="mini-swiss-item">
                                <span className="mini-swiss-slice" style={{background: RAG_COLORS[c] || RAG_COLORS.GREEN}} />
                                <span className="mini-swiss-name">{['SI','PC','IC','DS','PS','SS','ER','LS'][i]}</span>
                              </div>
                            ))}
                            <span className="mini-swiss-arrow">→</span>
                          </div>
                        )}
                      </div>
                      <div className="site-card-tile-group">
                        <div className="site-card-tile">
                          <div className="site-card-tile-icon" style={{background: RAG_BG[site.residualColor], color: RAG_COLORS[site.residualColor]}}>◈</div>
                          <div><div className="site-card-tile-val" style={{color: RAG_COLORS[site.residualColor]}}>{site.residualColor}</div><div className="site-card-tile-lbl">Residual Risk</div></div>
                        </div>
                        {site.hasData && site.residualBarrierColors && site.residualBarrierColors.length > 0 && (
                          <div className="mini-swiss-row">
                            {site.residualBarrierColors.map((c, i) => (
                              <div key={i} className="mini-swiss-item">
                                <span className="mini-swiss-slice" style={{background: RAG_COLORS[c] || RAG_COLORS.GREEN}} />
                                <span className="mini-swiss-name">{['SI','PC','IC','DS','PS','SS','ER','LS'][i]}</span>
                              </div>
                            ))}
                            <span className="mini-swiss-arrow">→</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="site-card-footer-pro">
                      <span>{site.hasData ? `${site.totalRecords} risk records imported` : 'No Excel data imported yet'}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Barrier Status Monitor */}
      <div className="wave-monitor-card">
        <div className="wave-monitor-header">
          <div className="wave-monitor-title">◈ BARRIER STATUS MONITOR</div>
          <div className="wave-monitor-live"><span className="wave-live-dot"/>LIVE</div>
        </div>
        <div className="wave-monitor-grid">
          {[
            { label: 'EFFECTIVE', count: barriers.filter(b => b.status === 'EFFECTIVE').length, color: '#00e676', icon: '✓' },
            { label: 'PARTIALLY FUNCTIONAL', count: barriers.filter(b => b.status === 'PARTIALLY FUNCTIONAL').length, color: '#FFB300', icon: '⚠' },
            { label: 'DEFECTIVE', count: barriers.filter(b => b.status === 'DEFECTIVE').length, color: '#FF1744', icon: '✕' },
          ].map(item => {
            const pct = barriers.length > 0 ? Math.round((item.count / barriers.length) * 100) : 0
            return (
              <div key={item.label} className="wave-row">
                <div className="wave-row-info">
                  <span className="wave-row-icon" style={{background: `${item.color}20`, color: item.color, boxShadow: `0 0 12px ${item.color}30`}}>{item.icon}</span>
                  <div className="wave-row-text">
                    <span className="wave-row-label">{item.label}</span>
                    <span className="wave-row-pct-bar">
                      <span className="wave-bar-track">
                        <span className="wave-bar-fill" style={{width: `${pct}%`, background: `linear-gradient(90deg, ${item.color}80, ${item.color})`, boxShadow: `0 0 8px ${item.color}50`}} />
                      </span>
                    </span>
                  </div>
                </div>
                <div className="wave-row-stats">
                  <span className="wave-row-count" style={{color: item.color}}>{item.count}</span>
                  <span className="wave-row-pct">{pct}%</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* AI Usage Widget — Admin/SuperAdmin only */}
      {aiUsage && isAdmin && aiUsage.key1 && (
        <div className="ai-usage-row">

          {/* KEY 1 widget */}
          <div className="ai-usage-card">
            <div className="ai-usage-left">
              <div className="ai-usage-label-top">◈ AI ENGINE · KEY 1</div>
              <div className="ai-usage-arc-wrap">
                <svg width="140" height="140" viewBox="0 0 140 140">
                  <path d="M 20 110 A 60 60 0 1 1 120 110" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="10" strokeLinecap="round"/>
                  <path
                    d="M 20 110 A 60 60 0 1 1 120 110"
                    fill="none"
                    stroke={aiUsage.key1.tokens_percentage >= 80 ? '#FF6B6B' : aiUsage.key1.tokens_percentage >= 50 ? '#FFD93D' : '#6BCB77'}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray="251"
                    strokeDashoffset={`${251 * (1 - aiUsage.key1.tokens_percentage / 100)}`}
                    style={{filter: `drop-shadow(0 0 6px ${aiUsage.key1.tokens_percentage >= 80 ? '#FF6B6B' : aiUsage.key1.tokens_percentage >= 50 ? '#FFD93D' : '#6BCB77'})`}}
                  />
                </svg>
                <div className="ai-usage-arc-center">
                  <span className="ai-usage-arc-pct">{aiUsage.key1.tokens_percentage}%</span>
                  <span className="ai-usage-arc-sub">consumed</span>
                </div>
              </div>
              <div className="ai-usage-model-tag">llama-3.3-70b-versatile</div>
            </div>
            <div className="ai-usage-right">
              <div className="ai-usage-right-header">
                <div>
                  <div className="ai-usage-right-title">Daily Token Usage</div>
                  <div className="ai-usage-right-sub">Groq API · Resets at midnight</div>
                </div>
                <div className={`ai-usage-pill ${aiUsage.key1.tokens_remaining > 10000 ? 'pill-ok' : aiUsage.key1.tokens_remaining > 0 ? 'pill-warn' : 'pill-err'}`}>
                  {aiUsage.key1.tokens_remaining > 10000 ? '● Active' : aiUsage.key1.tokens_remaining > 0 ? '● Low' : '● Exhausted'}
                </div>
              </div>
              <div className="ai-usage-track">
                <div className="ai-usage-track-fill" style={{
                  width: `${Math.min(aiUsage.key1.tokens_percentage, 100)}%`,
                  background: aiUsage.key1.tokens_percentage >= 80 ? 'linear-gradient(90deg,#FF6B6B,#FF4444)' : aiUsage.key1.tokens_percentage >= 50 ? 'linear-gradient(90deg,#FFD93D,#FF8C00)' : 'linear-gradient(90deg,#2563EB,#6BCB77)'
                }}/>
              </div>
              <div className="ai-usage-tiles">
                <div className="ai-usage-tile">
                  <div className="ai-usage-tile-icon" style={{background:'#FEF3C7',color:'#D97706'}}>↑</div>
                  <div><div className="ai-usage-tile-val">{aiUsage.key1.tokens_used.toLocaleString()}</div><div className="ai-usage-tile-lbl">Tokens Used</div></div>
                </div>
                <div className="ai-usage-tile">
                  <div className="ai-usage-tile-icon" style={{background:'#DCFCE7',color:'#16A34A'}}>↓</div>
                  <div><div className="ai-usage-tile-val" style={{color:'#16A34A'}}>{aiUsage.key1.tokens_remaining.toLocaleString()}</div><div className="ai-usage-tile-lbl">Remaining</div></div>
                </div>
                <div className="ai-usage-tile">
                  <div className="ai-usage-tile-icon" style={{background:'#EFF6FF',color:'#2563EB'}}>∞</div>
                  <div><div className="ai-usage-tile-val" style={{color:'#2563EB'}}>{(aiUsage.key1.tokens_limit/1000).toFixed(0)}K</div><div className="ai-usage-tile-lbl">Daily Limit</div></div>
                </div>
              </div>
              <div className="ai-usage-reset-note">
                Next reset: {new Date(new Date().setDate(new Date().getDate()+1)).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}, 00:00
              </div>
            </div>
          </div>

          {/* KEY 2 widget */}
          <div className="ai-usage-card">
            <div className="ai-usage-left" style={{background: 'linear-gradient(160deg, #1a1a2e 0%, #16213e 60%, #0f3460 100%)'}}>
              <div className="ai-usage-label-top">◈ AI ENGINE · KEY 2</div>
              <div className="ai-usage-arc-wrap">
                <svg width="140" height="140" viewBox="0 0 140 140">
                  <path d="M 20 110 A 60 60 0 1 1 120 110" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="10" strokeLinecap="round"/>
                  <path
                    d="M 20 110 A 60 60 0 1 1 120 110"
                    fill="none"
                    stroke={aiUsage.key2.tokens_percentage >= 80 ? '#FF6B6B' : aiUsage.key2.tokens_percentage >= 50 ? '#FFD93D' : '#6BCB77'}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray="251"
                    strokeDashoffset={`${251 * (1 - aiUsage.key2.tokens_percentage / 100)}`}
                    style={{filter: `drop-shadow(0 0 6px ${aiUsage.key2.tokens_percentage >= 80 ? '#FF6B6B' : aiUsage.key2.tokens_percentage >= 50 ? '#FFD93D' : '#6BCB77'})`}}
                  />
                </svg>
                <div className="ai-usage-arc-center">
                  <span className="ai-usage-arc-pct">{aiUsage.key2.tokens_percentage}%</span>
                  <span className="ai-usage-arc-sub">consumed</span>
                </div>
              </div>
              <div className="ai-usage-model-tag">llama-3.3-70b-versatile</div>
            </div>
            <div className="ai-usage-right">
              <div className="ai-usage-right-header">
                <div>
                  <div className="ai-usage-right-title">Daily Token Usage</div>
                  <div className="ai-usage-right-sub">Groq API · Resets at midnight</div>
                </div>
                <div className={`ai-usage-pill ${aiUsage.key2.tokens_remaining > 10000 ? 'pill-ok' : aiUsage.key2.tokens_remaining > 0 ? 'pill-warn' : 'pill-err'}`}>
                  {aiUsage.key2.tokens_remaining > 10000 ? '● Active' : aiUsage.key2.tokens_remaining > 0 ? '● Low' : '● Exhausted'}
                </div>
              </div>
              <div className="ai-usage-track">
                <div className="ai-usage-track-fill" style={{
                  width: `${Math.min(aiUsage.key2.tokens_percentage, 100)}%`,
                  background: aiUsage.key2.tokens_percentage >= 80 ? 'linear-gradient(90deg,#FF6B6B,#FF4444)' : aiUsage.key2.tokens_percentage >= 50 ? 'linear-gradient(90deg,#FFD93D,#FF8C00)' : 'linear-gradient(90deg,#2563EB,#6BCB77)'
                }}/>
              </div>
              <div className="ai-usage-tiles">
                <div className="ai-usage-tile">
                  <div className="ai-usage-tile-icon" style={{background:'#FEF3C7',color:'#D97706'}}>↑</div>
                  <div><div className="ai-usage-tile-val">{aiUsage.key2.tokens_used.toLocaleString()}</div><div className="ai-usage-tile-lbl">Tokens Used</div></div>
                </div>
                <div className="ai-usage-tile">
                  <div className="ai-usage-tile-icon" style={{background:'#DCFCE7',color:'#16A34A'}}>↓</div>
                  <div><div className="ai-usage-tile-val" style={{color:'#16A34A'}}>{aiUsage.key2.tokens_remaining.toLocaleString()}</div><div className="ai-usage-tile-lbl">Remaining</div></div>
                </div>
                <div className="ai-usage-tile">
                  <div className="ai-usage-tile-icon" style={{background:'#EFF6FF',color:'#2563EB'}}>∞</div>
                  <div><div className="ai-usage-tile-val" style={{color:'#2563EB'}}>{(aiUsage.key2.tokens_limit/1000).toFixed(0)}K</div><div className="ai-usage-tile-lbl">Daily Limit</div></div>
                </div>
              </div>
              <div className="ai-usage-reset-note">
                Next reset: {new Date(new Date().setDate(new Date().getDate()+1)).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}, 00:00
              </div>
            </div>
          </div>

        </div>
      )}

      {/* Recent Barriers */}
      <div className="recent-card">
        <div className="recent-header">
          <span className="chart-title">RECENT BARRIERS</span>
          <button className="view-all-btn" onClick={() => navigate('/barriers')}>View All →</button>
        </div>
        <div className="barriers-list">
          {barriers.slice(0, 5).map(b => {
            const statusColor = b.status === 'EFFECTIVE' ? '#16A34A' : b.status === 'DEFECTIVE' ? '#DC2626' : '#D97706'
            const indicatorColor = b.status === 'EFFECTIVE' ? '#16A34A' : b.status === 'DEFECTIVE' ? '#DC2626' : '#F59E0B'
            return (
              <div key={b.barrierId} className="barrier-row" onClick={() => navigate(`/checklist/${b.barrierId}`)}>
                <div className="barrier-row-indicator" style={{background: indicatorColor}} />
                <div className="barrier-row-name">{b.name}</div>
                <span className={`brf-type ${b.type === 'PREVENTIVE' ? 'type-prev' : 'type-mit'}`}>{b.type}</span>
                <span className="barrier-row-status" style={{color: statusColor, fontWeight: 700}}>{b.status}</span>
                <div className="barrier-row-risk">{b.riskPercentage}%</div>
                <div className="barrier-row-color" style={{background: RISK_COLORS[b.colorCode] || '#888'}} />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
