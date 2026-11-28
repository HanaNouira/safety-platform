import React, { useEffect, useState, useCallback } from 'react'
import { auditAPI, siteAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { exportPDF, exportExcel } from '../utils/exportUtils'
import './AuditLogPage.css'

const ACTION_COLORS = {
  CREATE: 'var(--accent-green)',
  UPDATE: 'var(--accent-blue)',
  DELETE: 'var(--accent-red)',
  LOGIN:  'var(--accent-orange)',
}

const ENTITY_ICONS = {
  Barrier:   '⬢',
  'Cumulative Risk': '◈',
  User:      '◉',
  Checklist: '✓',
}

export default function AuditLogPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const role = user?.role?.toUpperCase()

  // Only SUPER_ADMIN and ADMIN can access this page
  useEffect(() => {
    if (role !== 'SUPER_ADMIN' && role !== 'ADMIN') navigate('/bowtie')
  }, [role])

  const [logs, setLogs] = useState([])
  const [sites, setSites] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterAction, setFilterAction] = useState('ALL')
  const [filterEntity, setFilterEntity] = useState('ALL')
  const [filterUser, setFilterUser] = useState('')
  const [filterSite, setFilterSite] = useState('ALL')
  const [filterRole, setFilterRole] = useState('ALL')
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const siteFilter = role === 'SUPER_ADMIN' ? null : user?.siteId
      const [res, sitesRes] = await Promise.all([
        auditAPI.getAll(siteFilter),
        siteAPI.getAll()
      ])
      setLogs(res.data)
      setSites(sitesRes.data)
    } catch (err) {
      setError('Failed to load audit logs.')
    } finally {
      setLoading(false)
    }
  }, [user?.siteId, role])

  useEffect(() => { load() }, [load])

  // Filter logs
  const filtered = logs.filter(log => {
    if (filterAction !== 'ALL' && log.actionType !== filterAction) return false
    if (filterEntity !== 'ALL' && log.entityType !== filterEntity) return false
    if (filterRole !== 'ALL' && log.userRole !== filterRole) return false
    if (filterSite !== 'ALL' && String(log.siteId) !== String(filterSite)) return false
    if (filterUser && !log.userEmail?.toLowerCase().includes(filterUser.toLowerCase()) &&
        !log.userName?.toLowerCase().includes(filterUser.toLowerCase())) return false
    if (search && !log.description?.toLowerCase().includes(search.toLowerCase())) return false
    // Date range filter
    if (dateFrom) {
      const logDate = new Date(log.performedAt)
      const from = new Date(dateFrom)
      from.setHours(0, 0, 0, 0)
      if (logDate < from) return false
    }
    if (dateTo) {
      const logDate = new Date(log.performedAt)
      const to = new Date(dateTo)
      to.setHours(23, 59, 59, 999)
      if (logDate > to) return false
    }
    return true
  })

  const uniqueActions = ['ALL', ...new Set(logs.map(l => l.actionType).filter(Boolean))]
  const uniqueEntities = ['ALL', ...new Set(logs.map(l => l.entityType).filter(Boolean))]
  const uniqueRoles = ['ALL', ...new Set(logs.map(l => l.userRole).filter(Boolean))]

  const formatDate = (dt) => {
    if (!dt) return '—'
    return new Date(dt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
  }

  if (role !== 'SUPER_ADMIN') return null

  return (
    <div className="audit-page fade-in">
      <div className="audit-header">
        <div>
          <div className="audit-badge">
            <span className="audit-badge-icon">🛡</span>
            SUPER ADMIN
          </div>
          <h2 className="page-h2">Audit Log</h2>
          <p className="page-desc">Complete activity history of all platform actions</p>
        </div>
        <div className="audit-stats">
          <div className="audit-stat"><span style={{color:'var(--accent-blue)'}}>{logs.length}</span><span>TOTAL</span></div>
          <div className="audit-stat"><span style={{color:'var(--accent-green)'}}>{logs.filter(l=>l.actionType==='CREATE').length}</span><span>CREATED</span></div>
          <div className="audit-stat"><span style={{color:'var(--accent-blue)'}}>{logs.filter(l=>l.actionType==='UPDATE').length}</span><span>UPDATED</span></div>
          <div className="audit-stat"><span style={{color:'var(--accent-red)'}}>{logs.filter(l=>l.actionType==='DELETE').length}</span><span>DELETED</span></div>
        </div>
      </div>

      {/* Filters */}
      <div className="audit-filters">
        <input
          className="audit-search"
          placeholder="Search description..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <input
          className="audit-search"
          placeholder="Filter by user..."
          value={filterUser}
          onChange={e => setFilterUser(e.target.value)}
        />
        <select className="audit-select" value={filterAction} onChange={e => setFilterAction(e.target.value)}>
          {uniqueActions.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <select className="audit-select" value={filterEntity} onChange={e => setFilterEntity(e.target.value)}>
          {uniqueEntities.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
        <select className="audit-select" value={filterRole} onChange={e => setFilterRole(e.target.value)}>
          {uniqueRoles.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        {role === 'SUPER_ADMIN' && (
          <select className="audit-select" value={filterSite} onChange={e => setFilterSite(e.target.value)}>
            <option value="ALL">All Sites</option>
            {sites.map(s => <option key={s.siteId} value={s.siteId}>{s.name}</option>)}
          </select>
        )}
        <div className="audit-date-range">
          <span className="audit-date-label">FROM</span>
          <input
            type="date"
            className="audit-date-input"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
          />
          <span className="audit-date-label">TO</span>
          <input
            type="date"
            className="audit-date-input"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
          />
          {(dateFrom || dateTo) && (
            <button className="audit-clear-date" onClick={() => { setDateFrom(''); setDateTo('') }}>
              ✕ Clear
            </button>
          )}
        </div>
        <button className="audit-refresh" onClick={load}>↻ Refresh</button>
        <button className="audit-refresh" onClick={() => exportPDF({
          title: 'Audit Log Report',
          subtitle: `Generated on ${new Date().toLocaleString()}`,
          columns: [
            { header: 'Date', key: 'date' },
            { header: 'User', key: 'userName' },
            { header: 'Role', key: 'userRole' },
            { header: 'Action', key: 'actionType' },
            { header: 'Entity', key: 'entityType' },
            { header: 'Description', key: 'description' },
          ],
          data: filtered.map(l => ({ ...l, date: new Date(l.performedAt).toLocaleString() })),
          fileName: `audit-log-${Date.now()}`
        })}>📄 PDF</button>
        <button className="audit-refresh" onClick={() => exportExcel({
          title: 'Audit Log Report',
          columns: [
            { header: 'Date', key: 'date' },
            { header: 'User', key: 'userName' },
            { header: 'Email', key: 'userEmail' },
            { header: 'Role', key: 'userRole' },
            { header: 'Action', key: 'actionType' },
            { header: 'Entity', key: 'entityType' },
            { header: 'Description', key: 'description' },
          ],
          data: filtered.map(l => ({ ...l, date: new Date(l.performedAt).toLocaleString() })),
          fileName: `audit-log-${Date.now()}`
        })}>📊 Excel</button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="page-loading">Loading audit logs...</div>
      ) : error ? (
        <div className="audit-error">⚠ {error} <button onClick={load}>Retry</button></div>
      ) : (
        <div className="audit-table-wrap">
          <div className="audit-count">{filtered.length} entries</div>
          {filtered.length === 0 ? (
            <div className="empty-state">No audit logs found.</div>
          ) : (
            <table className="audit-table">
              <thead>
                <tr>
                  <th>DATE & TIME</th>
                  <th>USER</th>
                  <th>ROLE</th>
                  <th>ACTION</th>
                  <th>ENTITY</th>
                  <th>DESCRIPTION</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(log => (
                  <tr key={log.logId}>
                    <td className="audit-date">{formatDate(log.performedAt)}</td>
                    <td>
                      <div className="audit-user">
                        <span className="audit-user-name">{log.userName}</span>
                        <span className="audit-user-email">{log.userEmail}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`user-role role-${log.userRole?.toLowerCase()}`}>
                        {log.userRole}
                      </span>
                    </td>
                    <td>
                      <span className="audit-action" style={{color: ACTION_COLORS[log.actionType] || 'var(--text-primary)', borderColor: ACTION_COLORS[log.actionType]}}>
                        {log.actionType}
                      </span>
                    </td>
                    <td>
                      <span className="audit-entity">
                        {ENTITY_ICONS[log.entityType] || '◈'} {log.entityType}
                      </span>
                    </td>
                    <td className="audit-desc">{log.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
