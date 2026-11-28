import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { checklistAPI, barrierAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useChatContext } from '../context/ChatContext'
import { aiAPI } from '../services/api'
import './ChecklistPage.css'

const STATUS_OPTIONS = ['EFFECTIVE', 'PARTIALLY FUNCTIONAL', 'DEFECTIVE']
const COLOR_OPTIONS = ['GREEN', 'AMBER', 'RED']
const RISK_COLORS = {
  GREEN:  'var(--accent-green)',
  RED:    'var(--accent-red)',
  AMBER:  'var(--accent-orange)'
}

export default function ChecklistPage() {
  const { barrierId } = useParams()
  const navigate = useNavigate()
  const { user, isViewingOwnSite } = useAuth()

  const role = user?.role?.toUpperCase()
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN'
  const canEdit = (role === 'ADMIN' || role === 'RESPONSIBLE' || role === 'SUPER_ADMIN') && isViewingOwnSite()
  const { showToast } = useToast()
  const { setChatContext, askAI } = useChatContext()

  const [barrier, setBarrier] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  // AI analysis state
  const [aiResult, setAiResult] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)

  // Barrier edit state
  const [editingBarrier, setEditingBarrier] = useState(false)
  const [barrierForm, setBarrierForm] = useState({ status: '', riskPercentage: '', colorCode: '' })
  const [barrierSaving, setBarrierSaving] = useState(false)

  // Add checklist item
  const [newDesc, setNewDesc] = useState('')
  const [adding, setAdding] = useState(false)

  // Edit checklist item
  const [editId, setEditId] = useState(null)
  const [editDesc, setEditDesc] = useState('')

  // Deviation form (removed)
  const [showDevForm, setShowDevForm] = useState(false)
  const [devForm, setDevForm] = useState({})
  const [devError, setDevError] = useState('')
  const [editDevId, setEditDevId] = useState(null)

  // Deviation handlers (removed - kept as stubs to prevent JSX errors)
  const handleDevSubmit = (e) => { e.preventDefault() }
  const handleDevEdit = () => {}
  const handleDevDelete = () => {}
  const deviations = []

  const loadData = async () => {
    setLoading(true); setError(null)
    try {
      const [barrierRes, checklistRes] = await Promise.all([
        barrierAPI.getById(barrierId),
        checklistAPI.getByBarrier(barrierId),
      ])
      setBarrier(barrierRes.data)
      setBarrierForm({
        status: barrierRes.data.status || 'EFFECTIVE',
        riskPercentage: barrierRes.data.riskPercentage || 0,
        colorCode: barrierRes.data.colorCode || 'GREEN'
      })
      setItems(checklistRes.data)

      // Push context to ChatBot — includes last saved risk assessment from DB
      setChatContext({
        barrierName: barrierRes.data.name,
        barrierType: barrierRes.data.type,
        items: checklistRes.data.map(i => ({
          descriptionC: i.descriptionC,
          checked: i.checked
        })),
        safetyContext: {
          barrierName: barrierRes.data.name,
          barrierType: barrierRes.data.type,
          barrierRisk: barrierRes.data.riskPercentage || 0,
          barrierColor: barrierRes.data.colorCode || 'GREEN',
          barrierStatus: barrierRes.data.status || 'EFFECTIVE',
          recommendations: [],
          globalBowtieRisk: 0,
        },
        deviations: [],
      })
    } catch (err) {
      setError('Failed to load data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (barrierId) loadData()
    // Clear chat context when leaving the page
    return () => setChatContext(null)
  }, [barrierId])

  // Toggle checklist item — update locally for instant feedback, no page reload
  const handleToggle = async (itemId) => {
    // Update state immediately (optimistic)
    setItems(prev => prev.map(i =>
      i.itemId === itemId ? { ...i, checked: !i.checked } : i
    ))
    try {
      await checklistAPI.toggle(itemId)
      showToast('Item updated', 'success')
    } catch {
      // Revert on error
      setItems(prev => prev.map(i =>
        i.itemId === itemId ? { ...i, checked: !i.checked } : i
      ))
      showToast('Failed to update item', 'error')
    }
  }

  // Submit checklist
  const handleSubmit = async () => {
    setSaving(true)
    try {
      await loadData()
      showToast('Checklist submitted successfully!', 'success')
    } finally {
      setSaving(false)
    }
  }

  // Add item
  const handleAdd = async (e) => {
    e.preventDefault()
    if (!newDesc.trim()) return
    setAdding(true)
    try {
      await checklistAPI.create({ descriptionC: newDesc.trim(), checked: false, barrierId: Number(barrierId) })
      setNewDesc('')
      await loadData()
      showToast('Item added to checklist', 'success')
    } catch { showToast('Failed to add item', 'error') }
    finally { setAdding(false) }
  }

  // Edit item
  const handleEditSave = async (itemId) => {
    if (!editDesc.trim()) return
    try {
      await checklistAPI.update(itemId, { descriptionC: editDesc.trim(), checked: false, barrierId: Number(barrierId) })
      setEditId(null); setEditDesc('')
      await loadData()
      showToast('Item updated', 'success')
    } catch {
      showToast('Failed to update item', 'error')
    }
  }

  // Delete item
  const handleDelete = async (itemId) => {
    if (!window.confirm('Delete this item?')) return
    try {
      await checklistAPI.delete(itemId)
      await loadData()
      showToast('Item deleted', 'info')
    } catch {
      showToast('Failed to delete item', 'error')
    }
  }

  // Save barrier status/risk/color
  const handleBarrierSave = async () => {
    setBarrierSaving(true)
    try {
      await barrierAPI.update(Number(barrierId), {
        name: barrier.name,
        type: barrier.type,
        status: barrierForm.status,
        riskPercentage: parseFloat(barrierForm.riskPercentage),
        colorCode: barrierForm.colorCode
      })
      setEditingBarrier(false)
      await loadData()
      showToast('Barrier status updated successfully', 'success')
    } catch { showToast('Failed to update barrier', 'error') }
    finally { setBarrierSaving(false) }
  }

  // AI Risk Analysis
  const handleAiAnalyze = async () => {
    setAiLoading(true)
    setAiResult(null)
    try {
      const res = await aiAPI.analyzeBarrier(barrierId)
      setAiResult(res.data)
      showToast('AI analysis complete!', 'success')
      await loadData() // reload to get updated color/risk

      // ── Push real AI results to chatbot context ──
      setChatContext(prev => ({
        ...prev,
        barrierName: barrier?.name,
        barrierType: barrier?.type,
        items: items.map(i => ({ descriptionC: i.descriptionC, checked: i.checked })),
        safetyContext: {
          barrierName: barrier?.name,
          barrierType: barrier?.type,
          barrierRisk: res.data.riskPercentage,
          barrierColor: res.data.colorCode,
          barrierStatus: res.data.barrierStatus || res.data.colorCode,
          recommendations: res.data.recommendations || [],
          globalBowtieRisk: 0,
        },
        deviations: [],
      }))
    } catch (err) {
      showToast('AI analysis failed. Try again.', 'error')
    } finally {
      setAiLoading(false)
    }
  }

  if (loading) return (
    <div className="cl-page">
      <button className="back-btn" onClick={() => navigate('/barriers')}>← Back</button>
      <div className="page-loading">Loading...</div>
    </div>
  )

  if (error) return (
    <div className="cl-page">
      <button className="back-btn" onClick={() => navigate('/barriers')}>← Back</button>
      <div className="checklist-error">⚠ {error} <button onClick={loadData}>Retry</button></div>
    </div>
  )

  const checkedCount = items.filter(i => i.checked).length
  const progress = items.length > 0 ? Math.round((checkedCount / items.length) * 100) : 0
  const progressColor = progress === 100 ? 'var(--accent-green)' : progress >= 50 ? 'var(--accent-orange)' : 'var(--accent-red)'
  const statusColor = { EFFECTIVE: 'var(--accent-green)', 'PARTIALLY FUNCTIONAL': '#D97706', DEFECTIVE: 'var(--accent-red)', NOT_APPLICABLE: 'var(--text-muted)' }

  return (
    <div className="cl-page fade-in">
      <button className="back-btn" onClick={() => navigate('/barriers')}>← Back to Barriers</button>

      {/* ── Barrier Info Card ── */}
      <div className="cl-barrier-card">
        <div className="cl-barrier-header">
          <div>
            <h2 className="cl-barrier-name">{barrier?.name}</h2>
            <span className={`cl-type-badge ${barrier?.type === 'PREVENTIVE' ? 'badge-prev' : 'badge-mit'}`}>
              {barrier?.type}
            </span>
          </div>
          {canEdit && !editingBarrier && (
            <button className="cl-edit-barrier-btn" onClick={() => setEditingBarrier(true)}>
              ✎ Edit Status
            </button>
          )}
        </div>

        {!editingBarrier ? (
          <div className="cl-barrier-info">
            <div className="cl-info-row">
              <span>STATUS</span>
              <span style={{color: statusColor[barrier?.status] || 'var(--text-primary)', fontWeight: 700}}>
                {barrier?.status}
              </span>
            </div>
            <div className="cl-info-row">
              <span>RISK PERCENTAGE</span>
              <span>{barrier?.riskPercentage ?? '—'}%</span>
            </div>
            <div className="cl-info-row">
              <span>COLOR CODE</span>
              <span style={{color: RISK_COLORS[barrier?.colorCode] || 'var(--text-primary)', fontWeight: 700}}>
                ● {barrier?.colorCode}
              </span>
            </div>
          </div>
        ) : (
          <div className="cl-barrier-edit">
            <div className="cl-edit-row">
              <label>STATUS</label>
              <select value={barrierForm.status} onChange={e => setBarrierForm(p => ({...p, status: e.target.value}))}>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="cl-edit-row">
              <label>RISK PERCENTAGE (%)</label>
              <input type="number" min="0" max="100" value={barrierForm.riskPercentage}
                onChange={e => setBarrierForm(p => ({...p, riskPercentage: e.target.value}))} />
            </div>
            <div className="cl-edit-row">
              <label>COLOR CODE</label>
              <select value={barrierForm.colorCode} onChange={e => setBarrierForm(p => ({...p, colorCode: e.target.value}))}>
                {COLOR_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="cl-edit-actions">
              <button className="cancel-btn" onClick={() => setEditingBarrier(false)}>Cancel</button>
              <button className="primary-btn" onClick={handleBarrierSave} disabled={barrierSaving}>
                {barrierSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Checklist Section ── */}
      <div className="cl-section">
        <div className="cl-section-header">
          <div>
            <h3 className="cl-section-title">Checklist</h3>
            <span className="cl-section-sub">{checkedCount}/{items.length} items verified</span>
          </div>
          <div className="cl-progress-mini">
            <div className="cl-prog-bar"><div className="cl-prog-fill" style={{width:`${progress}%`, background: progressColor}}/></div>
            <span style={{color: progressColor, fontFamily:'var(--font-mono)', fontSize:'13px', fontWeight:700}}>{progress}%</span>
          </div>
        </div>

        {canEdit && isAdmin && (
          <form onSubmit={handleAdd} className="cl-add-form">
            <input className="cl-add-input" placeholder="Add new checklist item..." value={newDesc}
              onChange={e => setNewDesc(e.target.value)} />
            <button type="submit" className="cl-add-btn" disabled={adding || !newDesc.trim()}>
              {adding ? 'Adding...' : '+ Add'}
            </button>
          </form>
        )}

        <div className="cl-items-list">
          {items.length === 0 ? (
            <div className="cl-empty">No checklist items for this barrier.</div>
          ) : items.map((item, idx) => (
            <div key={item.itemId} className={`cl-item ${item.checked ? 'cl-item-checked' : ''}`}>
              <span className="cl-item-num">{String(idx + 1).padStart(2, '0')}</span>
              {canEdit ? (
                <button className={`cl-checkbox ${item.checked ? 'checked' : ''}`} onClick={() => handleToggle(item.itemId)}>
                  {item.checked ? '✓' : '○'}
                </button>
              ) : (
                <span className={`cl-checkbox-view ${item.checked ? 'checked' : ''}`}>{item.checked ? '✓' : '○'}</span>
              )}
              {isAdmin && editId === item.itemId ? (
                <input className="cl-edit-input" value={editDesc} onChange={e => setEditDesc(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleEditSave(item.itemId); if (e.key === 'Escape') setEditId(null) }} autoFocus />
              ) : (
                <span className="cl-item-text">{item.descriptionC}</span>
              )}
            
              {canEdit && isAdmin && (
                <div className="cl-item-actions">
                  {editId === item.itemId ? (
                    <>
                      <button className="cl-action-btn save" onClick={() => handleEditSave(item.itemId)}>✓</button>
                      <button className="cl-action-btn cancel" onClick={() => setEditId(null)}>✕</button>
                    </>
                  ) : (
                    <>
                      <button className="cl-action-btn edit" onClick={() => { setEditId(item.itemId); setEditDesc(item.descriptionC) }}>✎</button>
                      <button className="cl-action-btn delete" onClick={() => handleDelete(item.itemId)}>🗑</button>
                    </>
                  )}
                </div>
              )}
              {!item.checked && (
                <button
                  className="cl-ask-ai-btn"
                  title="Ask AI about this item"
                  onClick={() => askAI(`Explain checklist item ${idx + 1}: "${item.descriptionC}". What does it mean operationally, why is it important, what risk appears if it is not verified, and what should the operator physically inspect to verify it?`)}
                >
                  ◈ Ask AI
                </button>
              )}
            </div>
          ))}
        </div>

        {canEdit && items.length > 0 && (
          <div className="cl-footer">
            <button className="cl-submit-btn" onClick={handleSubmit} disabled={saving}>
              {saving ? 'Saving...' : `Submit Checklist (${checkedCount}/${items.length})`}
            </button>
          </div>
        )}
      </div>

      {/* ── AI Risk Analysis Section ── */}
      <div className="cl-section">
        <div className="cl-section-header">
          <div>
            <h3 className="cl-section-title">AI Risk Analysis</h3>
            <span className="cl-section-sub">Analyze this barrier using AI based on checklist</span>
          </div>
          <button
            className="cl-ai-btn"
            onClick={handleAiAnalyze}
            disabled={aiLoading}
          >
            {aiLoading ? '⏳ Analyzing...' : '◈ Analyze with AI'}
          </button>
        </div>

        {aiResult && (
          <div className={`cl-ai-result cl-ai-${aiResult.colorCode?.toLowerCase()}`}>
            {/* Score header */}
            <div className="cl-ai-header">
              <div className="cl-ai-risk">
                <span className="cl-ai-pct">{aiResult.riskPercentage}%</span>
                <span className={`cl-ai-badge badge-${aiResult.colorCode?.toLowerCase()}`}>
                  {aiResult.colorCode}
                </span>
              </div>
            </div>

            {/* Render plain-text analysis with section title detection */}
            <div className="cl-ai-explanation">
              {aiResult.explanation?.split('\n').map((line, i) => {
                const trimmed = line.trim()
                if (trimmed === '') return <span key={i} className="cl-ai-spacer" />

                // Markdown ## headers OR ALL-CAPS lines
                const isMarkdownHeader = /^#{1,3}\s+/.test(trimmed)
                const isAllCapsHeader  = /^[A-Z][A-Z\s\-&\/]{4,}$/.test(trimmed)
                if (isMarkdownHeader || isAllCapsHeader) {
                  const clean = trimmed.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '')
                  return <span key={i} className="cl-ai-section-heading">{clean}</span>
                }

                // Priority labels: CRITICAL/HIGH/MEDIUM/LOW at start of line
                const priorityMatch = trimmed.match(/^(CRITICAL|HIGH|MEDIUM|LOW)\s*:\s*/i)
                if (priorityMatch) {
                  const level = priorityMatch[1].toUpperCase()
                  const rest = trimmed.replace(/^(CRITICAL|HIGH|MEDIUM|LOW)\s*:\s*/i, '').replace(/\*\*/g, '')
                  return (
                    <span key={i} className="cl-ai-rec-item">
                      <span className={`cl-ai-priority cl-ai-priority-${level.toLowerCase()}`}>
                        {level} PRIORITY
                      </span>
                      <span className="cl-ai-rec-text">{rest}</span>
                    </span>
                  )
                }

                // Numbered items: "1." "2." "3."
                if (/^\d+\.\s/.test(trimmed)) {
                  return <span key={i} className="cl-ai-rec-header">{trimmed.replace(/\*\*/g, '')}</span>
                }

                // Strip any remaining **bold** markers
                return <span key={i} className="cl-ai-body-line">{trimmed.replace(/\*\*/g, '')}</span>
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
