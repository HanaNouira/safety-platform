import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { barrierAPI, checklistAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import './AllChecklistsPage.css'

export default function AllChecklistsPage() {
  const [barriers, setBarriers] = useState([])
  const [checklists, setChecklists] = useState({}) // { barrierId: [items] }
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()
  const { getEffectiveSiteId, selectedSiteId } = useAuth()

  useEffect(() => {
    const siteId = getEffectiveSiteId()
    barrierAPI.getAll(siteId).then(async res => {
      const barrierList = res.data
      setBarriers(barrierList)

      // Load checklist items for each barrier
      const checklistData = {}
      await Promise.all(
        barrierList.map(async b => {
          const c = await checklistAPI.getByBarrier(b.barrierId)
          checklistData[b.barrierId] = c.data
        })
      )
      setChecklists(checklistData)
    }).finally(() => setLoading(false))
  }, [selectedSiteId])

  const filtered = barriers.filter(b =>
    b.name.toLowerCase().includes(search.toLowerCase())
  )

  const getProgress = (barrierId) => {
    const items = checklists[barrierId] || []
    if (items.length === 0) return { checked: 0, total: 0, pct: 0 }
    const checked = items.filter(i => i.checked).length
    return { checked, total: items.length, pct: Math.round((checked / items.length) * 100) }
  }

  const getProgressColor = (pct) => {
    if (pct === 100) return 'var(--accent-green)'
    if (pct >= 50) return 'var(--accent-orange)'
    return 'var(--accent-red)'
  }

  if (loading) return <div className="page-loading">Loading checklists...</div>

  return (
    <div className="all-checklists-page fade-in">
      <div className="page-header">
        <div>
          <h2 className="page-h2">Checklists</h2>
          <p className="page-desc">Verification checklists for all safety barriers</p>
        </div>
        <input
          className="search-input"
          placeholder="Search barriers..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Summary stats */}
      <div className="cl-stats">
        <div className="cl-stat">
          <span className="cl-stat-val">{barriers.length}</span>
          <span className="cl-stat-label">TOTAL BARRIERS</span>
        </div>
        <div className="cl-stat">
          <span className="cl-stat-val" style={{color:'var(--accent-green)'}}>
            {barriers.filter(b => getProgress(b.barrierId).pct === 100).length}
          </span>
          <span className="cl-stat-label">FULLY VERIFIED</span>
        </div>
        <div className="cl-stat">
          <span className="cl-stat-val" style={{color:'var(--accent-red)'}}>
            {barriers.filter(b => getProgress(b.barrierId).pct === 0).length}
          </span>
          <span className="cl-stat-label">NOT STARTED</span>
        </div>
        <div className="cl-stat">
          <span className="cl-stat-val" style={{color:'var(--accent-orange)'}}>
            {barriers.filter(b => { const p = getProgress(b.barrierId).pct; return p > 0 && p < 100 }).length}
          </span>
          <span className="cl-stat-label">IN PROGRESS</span>
        </div>
      </div>

      {/* Checklist cards */}
      <div className="cl-grid">
        {filtered.map(b => {
          const { checked, total, pct } = getProgress(b.barrierId)
          const color = getProgressColor(pct)
          return (
            <div
              key={b.barrierId}
              className="cl-card"
              onClick={() => navigate(`/checklist/${b.barrierId}`)}
            >
              <div className="cl-card-header">
                <span className={`cl-type-badge ${b.type === 'PREVENTIVE' ? 'badge-prev' : 'badge-mit'}`}>
                  {b.type}
                </span>
                <span className={`status-badge status-${b.status?.toLowerCase()}`}>
                  {b.status}
                </span>
              </div>

              <h3 className="cl-card-name">{b.name}</h3>

              <div className="cl-progress-row">
                <div className="cl-progress-bar">
                  <div
                    className="cl-progress-fill"
                    style={{ width: `${pct}%`, background: color }}
                  />
                </div>
                <span className="cl-progress-pct" style={{ color }}>{pct}%</span>
              </div>

              <div className="cl-card-footer">
                <span className="cl-items-count">
                  {total === 0
                    ? 'No items yet'
                    : `${checked} / ${total} items verified`}
                </span>
                <span className="cl-open-btn">Open →</span>
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="empty-state">No barriers found matching "{search}"</div>
      )}
    </div>
  )
}
