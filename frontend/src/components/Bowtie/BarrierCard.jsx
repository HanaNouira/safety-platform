import React from 'react'
import './BarrierCard.css'

/**
 * BarrierCard — a single barrier box in the Bowtie diagram
 *
 * Props:
 * - barrier: { barrierId, name, status, riskPercentage, colorCode, type }
 * - onClick: function
 * - side: 'left' | 'right'
 */
export default function BarrierCard({ barrier, onClick, side }) {

  // Map status to visual style — must match backend values exactly
  const statusStyle = {
    EFFECTIVE:            { border: '#00e676', glow: 'rgba(0,230,118,0.25)',  dot: '#00e676' },
    'PARTIALLY FUNCTIONAL': { border: '#ffd600', glow: 'rgba(255,214,0,0.25)',  dot: '#ffd600' },
    DEFECTIVE:            { border: '#ff2d2d', glow: 'rgba(255,45,45,0.4)',   dot: '#ff2d2d' },
    NOT_APPLICABLE:       { border: '#555',    glow: 'rgba(100,100,100,0.1)', dot: '#555'    },
  }

  const style = statusStyle[barrier.status] || statusStyle.EFFECTIVE
  const isFailed = barrier.status === 'DEFECTIVE'
  const isDegraded = barrier.status === 'PARTIALLY FUNCTIONAL'

  return (
    <div
      className={`barrier-card-bowtie ${isFailed ? 'bc-failed' : ''} ${isDegraded ? 'bc-degraded' : ''}`}
      style={{
        '--card-border': style.border,
        '--card-glow': style.glow,
      }}
      onClick={() => onClick(barrier)}
      title={`${barrier.name} — ${barrier.status} — ${barrier.riskPercentage}%`}
    >
      {/* Status dot */}
      <span className="bc-dot" style={{ background: style.dot }} />

      {/* Barrier name */}
      <span className="bc-name">{barrier.name}</span>

      {/* Risk percentage */}
      <span className="bc-risk">{barrier.riskPercentage}%</span>
    </div>
  )
}
