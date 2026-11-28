import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { barrierAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import './BarriersDashboard.css'

// Exact grid layout matching the original diagram
// Each barrier has a fixed [row, col] position — matched by NAME (not ID)
// Left side: cols 0-6, Center: LOPC, Right side: cols 8-12
// Rows: 0-3

const GRID_LAYOUT = [
  // PREVENTIVE barriers — left side
  // Row 0
  { name: 'Seals On Rotating Equipment',       row: 0, col: 0 },
  { name: 'Isolation Of Equipment',            row: 0, col: 1 },
  { name: 'Preventive Maintenance',            row: 0, col: 2 },

  // Row 1
  { name: 'CUI External Corrosion',            row: 1, col: 0 },
  { name: 'Permit To Work',                    row: 1, col: 1 },
  { name: 'Maintenance triggered by inspection', row: 1, col: 2 },
  { name: 'Pipe Fitting',                      row: 1, col: 4 },
  { name: 'Leak testing at start-up',          row: 1, col: 5 },

  // Row 2 — the long row, same row as LOPC
  { name: 'Inspection Internal Corrosion',     row: 2, col: 0 },
  { name: 'Panel Monitoring & Intervention',   row: 2, col: 1 },
  { name: 'Control Loops',                     row: 2, col: 2 },
  { name: 'Alarm and Operator Intervention',   row: 2, col: 3 },
  { name: 'CR alarm-Operating Window design',  row: 2, col: 4 },
  { name: 'Trip Systems',                      row: 2, col: 5 },
  { name: 'Relief Valves',                     row: 2, col: 6 },

  // Row 3
  { name: 'Management Of Change(Mechanical)',  row: 3, col: 0 },
  { name: 'Inerting Equipment',                row: 3, col: 1 },
  { name: 'Use Of Procedure',                  row: 3, col: 2 },

  // MITIGATION barriers — right side
  // Row 1
  { name: 'Emergency Response',                row: 1, col: 10 },
  { name: 'Earthing Of Equipment',             row: 1, col: 11 },
  { name: 'Fire Fighting',                     row: 1, col: 12 },

  // Row 2 — same row as LOPC
  { name: 'Operator round for leak detection', row: 2, col: 8 },
  { name: 'Fire & Gas Detection',              row: 2, col: 9 },
  { name: 'Shutdown Systems',                  row: 2, col: 10 },
  { name: 'Control of Ignition Sources',       row: 2, col: 11 },
  { name: 'Civil Structure',                   row: 2, col: 12 },

  // Row 3
  { name: 'Facility Siting',                   row: 3, col: 12 },
]

const STATUS_STYLE = {
  EFFECTIVE:            { border: '#16A34A', bg: '#F0FDF4', dot: '#16A34A' },
  'PARTIALLY FUNCTIONAL': { border: '#D97706', bg: '#FFFBEB', dot: '#D97706' },
  DEFECTIVE:            { border: '#EF4444', bg: '#FEF2F2', dot: '#EF4444' },
  NOT_APPLICABLE:       { border: '#9CA3AF', bg: '#F9FAFB', dot: '#9CA3AF' },
}

// Color code map — used when AI or user sets a color code
const COLOR_MAP = {
  GREEN:  { border: '#16A34A', bg: '#F0FDF4', dot: '#16A34A' },
  AMBER:  { border: '#D97706', bg: '#FFFBEB', dot: '#D97706' },
  YELLOW: { border: '#D97706', bg: '#FFFBEB', dot: '#D97706' },
  ORANGE: { border: '#EA580C', bg: '#FFF7ED', dot: '#EA580C' },
  RED:    { border: '#DC2626', bg: '#FEF2F2', dot: '#DC2626' },
}

// Get style: colorCode takes priority over status
function getBarrierStyle(barrier) {
  const code = barrier.colorCode?.toUpperCase()
  if (code && COLOR_MAP[code]) return COLOR_MAP[code]
  return STATUS_STYLE[barrier.status?.toUpperCase()] || STATUS_STYLE.EFFECTIVE
}

export default function BarriersDashboard() {
  const [barriers, setBarriers] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()
  const { getEffectiveSiteId, selectedSiteId } = useAuth()

  useEffect(() => {
    const siteId = getEffectiveSiteId()
    barrierAPI.getAll(siteId)
      .then(res => setBarriers(res.data))
      .finally(() => setLoading(false))
  }, [selectedSiteId])

  // Build a map: barrier name (normalized) → barrier data
  const normalize = (s) => s?.toLowerCase().replace(/[^a-z0-9]/g, '') || ''
  const barrierMap = {}
  barriers.forEach(b => { barrierMap[normalize(b.name)] = b })

  // Lookup by normalized name
  const findBarrier = (layoutName) => {
    const key = normalize(layoutName)
    if (barrierMap[key]) return barrierMap[key]
    // Try plural/singular variants
    if (barrierMap[key + 's']) return barrierMap[key + 's']
    if (key.endsWith('s') && barrierMap[key.slice(0, -1)]) return barrierMap[key.slice(0, -1)]
    // Last resort: search all barriers for one containing the key or key containing it
    for (const b of barriers) {
      const bKey = normalize(b.name)
      if (bKey.includes(key) || key.includes(bKey)) return b
    }
    return null
  }

  const stats = {
    effective:          barriers.filter(b => b.status === 'EFFECTIVE').length,
    partiallyFunctional: barriers.filter(b => b.status === 'PARTIALLY FUNCTIONAL').length,
    defective:          barriers.filter(b => b.status?.toUpperCase() === 'DEFECTIVE').length,
    globalRisk: barriers.length > 0
      ? (barriers.reduce((s, b) => s + (b.riskPercentage || 0), 0) / barriers.length).toFixed(1)
      : 0
  }

  const handleSelect = (barrier) => {
    // Navigate directly to the full barrier page instead of showing popup
    navigate(`/barriers/${barrier.barrierId}`)
  }

  if (loading) return <div className="page-loading">Loading Bowtie diagram...</div>

  return (
    <div className="bowtie-dashboard">

      {/* Stats */}
      <div className="bt-stats">
        <div className="bt-stat"><span className="bt-stat-val" style={{color:'var(--accent-green)'}}>{stats.effective}</span><span className="bt-stat-label">EFFECTIVE</span></div>
        <div className="bt-stat"><span className="bt-stat-val" style={{color:'var(--accent-yellow)'}}>{stats.partiallyFunctional}</span><span className="bt-stat-label">PARTIALLY FUNCTIONAL</span></div>
        <div className="bt-stat"><span className="bt-stat-val" style={{color:'var(--accent-red)'}}>{stats.defective}</span><span className="bt-stat-label">DEFECTIVE</span></div>
        <div className="bt-stat-divider"/>
        <div className="bt-stat"><span className="bt-stat-val" style={{color: stats.globalRisk > 60 ? 'var(--accent-red)' : stats.globalRisk > 30 ? 'var(--accent-orange)' : 'var(--accent-green)'}}>{stats.globalRisk}%</span><span className="bt-stat-label">GLOBAL RISK</span></div>
        <div className="bt-stat"><span className="bt-stat-val" style={{color:'var(--accent-blue)'}}>{barriers.filter(b=>b.type==='PREVENTIVE').length}</span><span className="bt-stat-label">PREVENTIVE</span></div>
        <div className="bt-stat"><span className="bt-stat-val" style={{color:'var(--accent-orange)'}}>{barriers.filter(b=>b.type==='MITIGATION').length}</span><span className="bt-stat-label">MITIGATION</span></div>
      </div>

      {/* Legend */}
      <div className="bt-legend">
        <div className="bt-legend-item"><span style={{background:'#00e676'}}/>EFFECTIVE</div>
        <div className="bt-legend-item"><span style={{background:'#D97706'}}/>PARTIALLY FUNCTIONAL</div>
        <div className="bt-legend-item"><span style={{background:'#ff2d2d'}}/>DEFECTIVE</div>
        <div className="bt-legend-sep"/>
        <div className="bt-legend-item" style={{color:'var(--accent-blue)'}}>← PREVENTIVE</div>
        <div className="bt-legend-item" style={{color:'var(--accent-orange)'}}>MITIGATION →</div>
      </div>

      {/* Bowtie Grid */}
      <div className="bt-grid-container">
        <div className="bt-grid-labels">
          <span className="bt-grid-label-left">← PREVENTION</span>
          <span className="bt-grid-label-right">MITIGATION →</span>
        </div>

        <div className="bt-grid-wrap">
          <div className="bt-css-grid">
            {/* LOPC center — at col 10, row 2 (the long row) */}
            <div className="bt-lopc-wrapper">
              <div className="bt-lopc">
                <div className="bt-lopc-ring"/>
                <div className="bt-lopc-inner">
                  <span className="bt-lopc-title">LoPC</span>
                  <span className="bt-lopc-sub">Loss Of Primary</span>
                  <span className="bt-lopc-sub">Containment</span>
                </div>
              </div>
            </div>

            {/* All barriers with explicit grid positions */}
            {GRID_LAYOUT.map(({ name, row, col }) => {
              const barrier = findBarrier(name)
              if (!barrier) return null
              const style = getBarrierStyle(barrier)
              return (
                <div
                  key={barrier.barrierId}
                  className={`bt-cell bt-barrier-cell ${barrier.status?.toUpperCase() === 'DEFECTIVE' ? 'cell-failed' : ''}`}
                  style={{
                    '--cell-border': style.border,
                    '--cell-bg': style.bg,
                    gridRow: row + 1,
                    gridColumn: col + 1,
                  }}
                  onClick={() => handleSelect(barrier)}
                  title={barrier.name}
                >
                  <span className="bt-cell-dot" style={{background: style.dot}}/>
                  <span className="bt-cell-name">{barrier.name}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* No popup needed — clicking a barrier navigates to the full barrier page */}
    </div>
  )
}
