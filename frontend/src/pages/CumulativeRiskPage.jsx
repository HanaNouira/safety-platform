import React, { useState, useEffect, useRef } from 'react'
import { cumulativeAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { exportPDF, exportExcel } from '../utils/exportUtils'
import './CumulativeRiskPage.css'

const BARRIER_NAMES = {
  SI: 'Structural Integrity', PC: 'Process Containment', IC: 'Ignition Control',
  DS: 'Detection Systems', PS: 'Protection Systems', SS: 'Shutdown Systems',
  ER: 'Emergency Response', LS: 'Life Saving'
}

const COLOR_MAP = { GREEN: '#16A34A', AMBER: '#F59E0B', RED: '#DC2626' }

function CheeseSlice({ color, label }) {
  const fill = COLOR_MAP[color] || COLOR_MAP.GREEN
  const darkFill = color === 'GREEN' ? '#15803D' : color === 'AMBER' ? '#D97706' : '#B91C1C'
  return (
    <div className="cheese-slice" title={`${label}: ${color}`}>
      <svg viewBox="0 0 70 90" className="cheese-svg">
        {/* Main tilted slice shape */}
        <path d="M15 5 L60 0 L55 85 L10 90 Z" fill={fill} stroke={darkFill} strokeWidth="1.5"/>
        {/* Holes */}
        <ellipse cx="35" cy="20" rx="6" ry="5" fill="rgba(255,255,255,0.5)" stroke={darkFill} strokeWidth="0.5"/>
        <ellipse cx="25" cy="45" rx="5" ry="4" fill="rgba(255,255,255,0.5)" stroke={darkFill} strokeWidth="0.5"/>
        <ellipse cx="42" cy="55" rx="4" ry="5" fill="rgba(255,255,255,0.5)" stroke={darkFill} strokeWidth="0.5"/>
        <ellipse cx="30" cy="72" rx="5" ry="4" fill="rgba(255,255,255,0.5)" stroke={darkFill} strokeWidth="0.5"/>
        {/* Edge highlight */}
        <path d="M15 5 L60 0 L55 85 L10 90 Z" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1" strokeDasharray="0"/>
      </svg>
    </div>
  )
}

export default function CumulativeRiskPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [history, setHistory] = useState([])
  const [selectedBatch, setSelectedBatch] = useState(null)
  const [systems, setSystems] = useState([])
  const [selectedSystem, setSelectedSystem] = useState(null)
  const [systemSearch, setSystemSearch] = useState('')
  const fileRef = useRef(null)
  const { user, isViewingOwnSite, getEffectiveSiteId, getEffectiveSiteName, selectedSiteId } = useAuth()
  const { showToast } = useToast()
  const role = user?.role?.toUpperCase()
  const canUpload = ['ADMIN', 'SUPER_ADMIN', 'RESPONSIBLE'].includes(role) && isViewingOwnSite()

  useEffect(() => {
    loadHistory()
    loadSystems()
    loadSwissCheese()
  }, [selectedSiteId])

  const loadSystems = async () => {
    try {
      const siteId = getEffectiveSiteId()
      const res = await cumulativeAPI.getSystems(siteId)
      setSystems(res.data || [])
    } catch {}
  }

  const loadHistory = async () => {
    try {
      const siteId = getEffectiveSiteId()
      const res = await cumulativeAPI.getHistory(siteId)
      setHistory(res.data || [])
    } catch {}
  }

  const loadSwissCheese = async (batchId) => {
    setLoading(true)
    try {
      const siteId = getEffectiveSiteId()
      const res = await cumulativeAPI.getSwissCheese(batchId || selectedBatch, siteId, selectedSystem)
      setData(res.data)
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  // Reload when system changes
  useEffect(() => {
    loadSwissCheese()
  }, [selectedSystem])

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const siteId = getEffectiveSiteId()
      const res = await cumulativeAPI.importExcel(formData, siteId)
      showToast(`Imported ${res.data.recordsImported} records`, 'success')
      setSelectedBatch(res.data.batchId)
      await loadHistory()
      await loadSwissCheese(res.data.batchId)
    } catch (err) {
      showToast('Import failed: ' + (err.response?.data?.error || 'Unknown error'), 'error')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleDeleteBatch = async () => {
    if (!selectedBatch) return
    if (!window.confirm(`Delete batch "${selectedBatch}" and all its records? This cannot be undone.`)) return
    try {
      await cumulativeAPI.deleteBatch(selectedBatch)
      showToast(`Batch "${selectedBatch}" deleted`, 'info')
      setSelectedBatch(null)
      await loadHistory()
      await loadSwissCheese()
    } catch (err) {
      showToast('Failed to delete batch', 'error')
    }
  }

  // Export functions
  const canExport = ['ADMIN', 'SUPER_ADMIN', 'RESPONSIBLE'].includes(role)

  const handleExportPDF = async () => {
    if (!data || !data.barriers) return
    const { default: jsPDF } = await import('jspdf')
    const { default: autoTable } = await import('jspdf-autotable')
    const { default: html2canvas } = await import('html2canvas')

    const doc = new jsPDF('landscape')

    // Header
    doc.setFontSize(18)
    doc.setTextColor(26, 45, 90)
    doc.text('Cumulative Risk Report — Swiss Cheese Model', 14, 15)
    doc.setFontSize(11)
    doc.setTextColor(100)
    doc.text(`Site: ${getEffectiveSiteName()} | Initial: ${data.siteInitialColor} | Residual: ${data.siteResidualColor}`, 14, 22)
    doc.setFontSize(9)
    doc.setTextColor(150)
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28)

    // Capture Swiss Cheese visualization as image
    const swissSection = document.querySelector('.swiss-cheese-section')
    if (swissSection) {
      try {
        const canvas = await html2canvas(swissSection, { scale: 2, backgroundColor: '#ffffff' })
        const imgData = canvas.toDataURL('image/png')
        const imgWidth = 270
        const imgHeight = (canvas.height / canvas.width) * imgWidth
        doc.addImage(imgData, 'PNG', 14, 32, imgWidth, Math.min(imgHeight, 100))
      } catch (e) {
        console.error('Failed to capture Swiss Cheese:', e)
      }
    }

    // Add table on next page
    doc.addPage()
    doc.setFontSize(14)
    doc.setTextColor(26, 45, 90)
    doc.text('Node Details', 14, 15)

    const columns = [
      { header: 'Barrier', key: 'barrier' },
      { header: 'Node', key: 'node' },
      { header: 'Initial Risk', key: 'initialRisk' },
      { header: 'Initial Color', key: 'initialColor' },
      { header: 'Residual Risk', key: 'residualRisk' },
      { header: 'Residual Color', key: 'residualColor' },
    ]
    const rows = data.barriers.flatMap(b =>
      b.nodes.filter(n => n.count > 0).map(n => ({
        barrier: b.name,
        node: n.node,
        initialRisk: (n.initialBreakdown || []).join(', '),
        initialColor: n.initialColor,
        residualRisk: (n.residualBreakdown || []).join(', '),
        residualColor: n.residualColor,
      }))
    )

    autoTable(doc, {
      startY: 20,
      head: [columns.map(c => c.header)],
      body: rows.map(row => columns.map(c => String(row[c.key] ?? ''))),
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [26, 45, 90], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { left: 14, right: 14 },
    })

    // Footer on all pages
    const pageCount = doc.internal.getNumberOfPages()
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i)
      doc.setFontSize(8)
      doc.setTextColor(150)
      doc.text(`APO Platform — HSSE Risk Management | Page ${i}/${pageCount}`, 14, doc.internal.pageSize.height - 10)
    }

    doc.save(`cumulative-risk-${Date.now()}.pdf`)
  }

  const handleExportExcel = () => {
    if (!data || !data.barriers) return
    const columns = [
      { header: 'Barrier', key: 'barrier' },
      { header: 'Node', key: 'node' },
      { header: 'Initial Risk', key: 'initialRisk' },
      { header: 'Initial Color', key: 'initialColor' },
      { header: 'Residual Risk', key: 'residualRisk' },
      { header: 'Residual Color', key: 'residualColor' },
    ]
    const rows = data.barriers.flatMap(b =>
      b.nodes.filter(n => n.count > 0).map(n => ({
        barrier: b.name,
        node: n.node,
        initialRisk: (n.initialBreakdown || []).join(', '),
        initialColor: n.initialColor,
        residualRisk: (n.residualBreakdown || []).join(', '),
        residualColor: n.residualColor,
      }))
    )
    exportExcel({
      title: `Cumulative Risk Report — ${getEffectiveSiteName()}`,
      columns, data: rows,
      fileName: `cumulative-risk-${Date.now()}`
    })
  }

  const handleDeleteAll = async () => {
    if (!window.confirm('Delete ALL imported cumulative risk data? This cannot be undone.')) return
    try {
      const siteId = getEffectiveSiteId()
      await cumulativeAPI.deleteAll(siteId)
      showToast('All data deleted successfully', 'info')
      setSelectedBatch(null)
      setData(null)
      await loadHistory()
      await loadSwissCheese()
    } catch (err) {
      showToast('Failed to delete data: ' + (err.response?.data?.error || 'Unknown error'), 'error')
    }
  }

  return (
    <div className="cumulative-page fade-in">
      <div className="cum-header">
        <div>
          <h2 className="cum-title">Cumulative Risk Monitoring</h2>
          <p className="cum-sub">Swiss Cheese Model — Barrier Health Assessment</p>
        </div>
        {canUpload && (
          <div style={{display:'flex', gap:'10px', alignItems:'center'}}>
            <label className={`cum-upload-btn ${uploading ? 'disabled' : ''}`}>
              {uploading ? '⏳ Importing...' : '📊 Import Excel'}
              <input ref={fileRef} type="file" accept=".xlsx" onChange={handleUpload} disabled={uploading} style={{display:'none'}} />
            </label>
            {data && data.totalRecords > 0 && (
              <button className="cum-delete-btn" onClick={handleDeleteAll}>
                🗑 Delete Data
              </button>
            )}
            {canExport && data && data.barriers && (
              <>
                <button className="cum-export-btn" onClick={handleExportPDF}>📄 Export PDF</button>
                <button className="cum-export-btn" onClick={handleExportExcel}>📊 Export Excel</button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Batch selector */}
      {history.length > 0 && (
        <div className="cum-batch-row">
          <label className="cum-batch-label">Import Batch:</label>
          <select className="cum-batch-select" value={selectedBatch || ''} onChange={e => { setSelectedBatch(e.target.value); loadSwissCheese(e.target.value) }}>
            <option value="">All Data</option>
            {history.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <span className="cum-total">{data?.totalRecords || 0} records</span>
          {canUpload && selectedBatch && (
            <button className="cum-delete-btn" onClick={handleDeleteBatch} title="Delete this batch">
              🗑 Delete Batch
            </button>
          )}
        </div>
      )}

      {/* System filter */}
      {systems.length > 0 && (
        <div className="cum-system-filter">
          <label className="cum-batch-label">🔍 Filter by System:</label>
          <div className="cum-system-select-wrap">
            <input
              className="cum-system-search"
              type="text"
              placeholder="Search system..."
              value={systemSearch}
              onChange={e => setSystemSearch(e.target.value)}
            />
            <select
              className="cum-batch-select cum-system-select"
              value={selectedSystem || ''}
              onChange={e => { setSelectedSystem(e.target.value || null); setSystemSearch('') }}
            >
              <option value="">All Systems (Site-Level)</option>
              {systems
                .filter(s => !systemSearch || s.toLowerCase().includes(systemSearch.toLowerCase()))
                .map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          {selectedSystem && (
            <div className="cum-system-active">
              <span>📋 Analyzing: <strong>{selectedSystem}</strong></span>
              <button className="cum-system-clear" onClick={() => setSelectedSystem(null)}>✕ Clear</button>
            </div>
          )}
        </div>
      )}

      {/* Site-level RAG */}
      {data && (
        <div className="cum-site-rag">
          <div className="cum-site-card">
            <div className="cum-site-label">INITIAL RISK</div>
            <div className="cum-site-dot" style={{background: COLOR_MAP[data.siteInitialColor]}} />
            <div className="cum-site-color">{data.siteInitialColor}</div>
          </div>
          <div className="cum-site-card">
            <div className="cum-site-label">RESIDUAL RISK</div>
            <div className="cum-site-dot" style={{background: COLOR_MAP[data.siteResidualColor]}} />
            <div className="cum-site-color">{data.siteResidualColor}</div>
          </div>
        </div>
      )}

      {/* Swiss Cheese Visualization */}
      {data && data.barriers && (
        <div className="swiss-cheese-section">
          <h3 className="swiss-title">INITIAL RISK</h3>
          <div className="swiss-row">
            <div className="swiss-line" />
            {data.barriers.map(b => (
              <div key={b.code + '-initial'} className="swiss-barrier">
                <CheeseSlice color={b.initialColor} label={b.name} />
                <div className="swiss-barrier-name">{b.name}</div>
              </div>
            ))}
            <div className="swiss-arrow">→</div>
          </div>

          <h3 className="swiss-title" style={{marginTop:'32px'}}>RESIDUAL RISK</h3>
          <div className="swiss-row">
            <div className="swiss-line" />
            {data.barriers.map(b => (
              <div key={b.code + '-residual'} className="swiss-barrier">
                <CheeseSlice color={b.residualColor} label={b.name} />
                <div className="swiss-barrier-name">{b.name}</div>
              </div>
            ))}
            <div className="swiss-arrow">→</div>
          </div>
        </div>
      )}

      {/* Node details table */}
      {data && data.barriers && (
        <div className="cum-table-section">
          <h3 className="cum-table-title">Node Details</h3>
          <div className="cum-table-wrap">
            <table className="cum-table">
              <thead>
                <tr>
                  <th>Barrier</th>
                  <th>Node</th>
                  <th>Initial Risk</th>
                  <th>Initial Color</th>
                  <th>Residual Risk</th>
                  <th>Residual Color</th>
                </tr>
              </thead>
              <tbody>
                {data.barriers.flatMap(b => b.nodes.filter(n => n.count > 0).map(n => (
                  <tr key={`${b.code}-${n.node}`}>
                    <td><strong>{b.name}</strong></td>
                    <td>{n.node}</td>
                    <td className="cum-breakdown-cell">
                      {(n.initialBreakdown || []).map((line, i) => (
                        <div key={i}>{line}</div>
                      ))}
                    </td>
                    <td><span className="cum-dot" style={{background: COLOR_MAP[n.initialColor]}} />{n.initialColor}</td>
                    <td className="cum-breakdown-cell">
                      {(n.residualBreakdown || []).map((line, i) => (
                        <div key={i}>{line}</div>
                      ))}
                    </td>
                    <td><span className="cum-dot" style={{background: COLOR_MAP[n.residualColor]}} />{n.residualColor}</td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!data && !loading && (
        <div className="cum-empty">
          <div style={{fontSize:'48px', marginBottom:'16px'}}>📊</div>
          <div>No cumulative risk data available.</div>
          <div style={{color:'var(--text-muted)', marginTop:'8px'}}>Upload an Excel file to start monitoring.</div>
        </div>
      )}
    </div>
  )
}
