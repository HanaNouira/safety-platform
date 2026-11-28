import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { siteAPI, cumulativeAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import './SiteSelectorPage.css'

const RAG_COLORS = { GREEN: '#16A34A', AMBER: '#F59E0B', RED: '#DC2626' }

const SITE_IMAGES = {
  'HANNIBAL TERMINAL': '/Hannibal Plant.png',
  'HASDRUBAL PLATFORM': '/Hasdrubal Platform.png',
  'HASDRUBAL TERMINAL': '/Hasdrubal Plant.png',
  'GABES LPG STORAGE': '/LPG Gabes.png',
  'MISKAR PLATFORM': '/miskar-.png',
}

export default function SiteSelectorPage() {
  const [sites, setSites] = useState([])
  const [loading, setLoading] = useState(true)
  const { user, switchSite } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    cumulativeAPI.getSitesSummary()
      .then(res => setSites(res.data || []))
      .catch(() => siteAPI.getAll().then(res => setSites(res.data.map(s => ({ ...s, siteId: s.siteId, siteName: s.name, globalRisk: 0, hasData: false })))))
      .finally(() => setLoading(false))
  }, [])

  const handleSelect = (site) => {
    switchSite(site.siteId, site.siteName)
    navigate('/dashboard')
  }

  if (loading) return <div className="ss-loading">Loading sites...</div>

  return (
    <div className="ss-root">
      <div className="ss-bg-overlay" />

      <div className="ss-content">
        <div className="ss-header">
          <img src="/AMILCAR.png" alt="APO" className="ss-logo" />
          <h1 className="ss-title">Select Operational Site</h1>
          <p className="ss-subtitle">Welcome, <strong>{user?.name}</strong> — Choose a site to monitor</p>
        </div>

        <div className="ss-grid">
          {sites.map(site => {
            const pct = site.globalRisk || 0
            const color = pct > 60 ? '#DC2626' : pct > 30 ? '#F59E0B' : '#16A34A'
            const bgImage = SITE_IMAGES[site.siteName] || '/siteimg.png'
            const isOwnSite = site.siteId === user?.siteId

            return (
              <div key={site.siteId} className={`ss-card ${isOwnSite ? 'ss-card-own' : ''}`} onClick={() => handleSelect(site)}>
                <div className="ss-card-img" style={{ backgroundImage: `url('${bgImage}')` }}>
                  <div className="ss-card-img-overlay" />
                  <div className="ss-card-img-content">
                    <span className="ss-card-risk" style={{ color }}>{pct}%</span>
                    <span className="ss-card-risk-label">Global Risk</span>
                  </div>
                </div>
                <div className="ss-card-body">
                  <div className="ss-card-name">{site.siteName}</div>
                  {!isOwnSite && user?.role !== 'SUPER_ADMIN' && (
                    <span className="ss-readonly-badge">👁 Read Only</span>
                  )}
                  <div className="ss-card-meta">
                    {isOwnSite && <span className="ss-own-badge">● My Site</span>}
                    {site.hasData && <span className="ss-data-badge">Data Available</span>}
                  </div>
                  <div className="ss-card-stats">
                    <span>Initial: <strong style={{color: RAG_COLORS[site.initialColor]}}>{site.initialColor}</strong></span>
                    <span>Residual: <strong style={{color: RAG_COLORS[site.residualColor]}}>{site.residualColor}</strong></span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* IOGP Life-Saving Rules Footer */}
        <div className="ss-footer">
          <div className="ss-footer-title">IOGP Life-Saving Rules</div>
          <div className="ss-footer-img-wrap">
            <img src="/IOGP.png" alt="IOGP Life-Saving Rules" className="ss-footer-img" />
          </div>
        </div>
      </div>
    </div>
  )
}
