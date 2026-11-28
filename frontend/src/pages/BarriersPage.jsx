import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { barrierAPI, checklistAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import './BarriersPage.css'

export default function BarriersPage() {
  const [barriers, setBarriers] = useState([])
  const [checklistCounts, setChecklistCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')
  const navigate = useNavigate()
  const { getEffectiveSiteId, selectedSiteId } = useAuth()

  useEffect(() => {
    const siteId = getEffectiveSiteId()
    barrierAPI.getAll(siteId).then(async res => {
      const list = res.data
      setBarriers(list)

      // Load checklist count for each barrier
      const counts = {}
      await Promise.all(list.map(async b => {
        try {
          const c = await checklistAPI.getByBarrier(b.barrierId)
          counts[b.barrierId] = c.data.length
        } catch {
          counts[b.barrierId] = 0
        }
      }))
      setChecklistCounts(counts)
    }).finally(() => setLoading(false))
  }, [selectedSiteId])

  const filtered = barriers
    .filter(b => filter === 'ALL' || b.type === filter)
    .filter(b => b.name.toLowerCase().includes(search.toLowerCase()))

  const statusColor = {
    EFFECTIVE:             'var(--accent-green)',
    'PARTIALLY FUNCTIONAL':'#F59E0B',
    DEFECTIVE:             'var(--accent-red)',
    NOT_APPLICABLE:        'var(--text-muted)'
  }

  if (loading) return <div className="page-loading">Loading barriers...</div>

  return (
    <div className="barriers-page fade-in">
      <div className="page-header">
        <div>
          <h2 className="page-h2">Barriers</h2>
          <p className="page-desc">Click a barrier to view and fill its checklist</p>
        </div>
        <div className="header-actions">
          <input
            className="search-input"
            placeholder="Search barriers..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div className="filter-tabs">
            {['ALL', 'PREVENTIVE', 'MITIGATION'].map(f => (
              <button
                key={f}
                className={`filter-tab ${filter === f ? 'active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="barriers-list-full">
        {filtered.length === 0 ? (
          <div className="empty-state">No barriers found.</div>
        ) : (
          filtered.map(b => {
            const count = checklistCounts[b.barrierId] ?? 0
            const color = statusColor[b.status] || 'var(--text-muted)'
            return (
              <div
                key={b.barrierId}
                className="barrier-row-full"
                onClick={() => navigate(`/barriers/${b.barrierId}`)}
              >
                {/* Color indicator */}
                <div className="brf-indicator" style={{ background: color }} />

                {/* Name */}
                <div className="brf-name">{b.name}</div>

                {/* Type badge */}
                <span className={`brf-type ${b.type === 'PREVENTIVE' ? 'type-prev' : 'type-mit'}`}>
                  {b.type}
                </span>

                {/* Status */}
                <span className="brf-status" style={{ color }}>
                  {b.status}
                </span>

                {/* Checklist count */}
                <span className="brf-checklist">
                  {count === 0
                    ? <span style={{color:'var(--text-muted)'}}>No checklist</span>
                    : <span style={{color:'var(--accent-blue)'}}>{count} items</span>
                  }
                </span>

                {/* Risk */}
                <span className="brf-risk">{b.riskPercentage}%</span>

                {/* Arrow */}
                <span className="brf-arrow">→</span>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
