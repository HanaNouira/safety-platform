import React, { useState } from 'react'
import './BarrierChecklist.css'

/**
 * BarrierChecklist Component
 *
 * Props:
 * - barrierName: string — name of the barrier
 * - items: array of { itemId, descriptionC, checked }
 * - onSubmit: function — called with array of { itemId, checked }
 * - loading: boolean — disables submit while saving
 */
export default function BarrierChecklist({ barrierName, items, onSubmit, loading }) {

  // State: keep track of checked/unchecked for each item
  // We create a map: { itemId: true/false }
  const [answers, setAnswers] = useState(() => {
    const initial = {}
    items.forEach(item => {
      initial[item.itemId] = item.checked  // start with current DB value
    })
    return initial
  })

  const [submitted, setSubmitted] = useState(false)

  // Called when user clicks a checkbox
  const handleToggle = (itemId) => {
    setAnswers(prev => ({
      ...prev,
      [itemId]: !prev[itemId]  // flip true → false or false → true
    }))
    setSubmitted(false) // reset success message if user changes something
  }

  // Called when user clicks Submit
  const handleSubmit = async () => {
    // Format data to send to backend: [ { itemId: 1, checked: true }, ... ]
    const result = items.map(item => ({
      itemId: item.itemId,
      checked: answers[item.itemId]
    }))

    await onSubmit(result)
    setSubmitted(true)
  }

  // Count how many items are checked
  const checkedCount = Object.values(answers).filter(v => v === true).length
  const totalCount = items.length
  const progress = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0

  // Determine progress color
  const progressColor =
    progress === 100 ? 'var(--accent-green)' :
    progress >= 50   ? 'var(--accent-orange)' :
                       'var(--accent-red)'

  return (
    <div className="barrier-checklist">

      {/* Header */}
      <div className="bcl-header">
        <div className="bcl-title">
          <span className="bcl-icon">⬢</span>
          <div>
            <h2>{barrierName}</h2>
            <p className="bcl-subtitle">Safety Verification Checklist</p>
          </div>
        </div>

        {/* Progress */}
        <div className="bcl-progress-box">
          <div className="bcl-progress-label">
            {checkedCount} / {totalCount} verified
          </div>
          <div className="bcl-progress-bar">
            <div
              className="bcl-progress-fill"
              style={{ width: `${progress}%`, background: progressColor }}
            />
          </div>
          <div className="bcl-progress-pct" style={{ color: progressColor }}>
            {progress}%
          </div>
        </div>
      </div>

      {/* Checklist Items */}
      <div className="bcl-items">
        {items.length === 0 ? (
          <div className="bcl-empty">No checklist items for this barrier.</div>
        ) : (
          items.map((item, index) => {
            const isChecked = answers[item.itemId]
            return (
              <div
                key={item.itemId}
                className={`bcl-item ${isChecked ? 'bcl-item-checked' : 'bcl-item-unchecked'}`}
                onClick={() => handleToggle(item.itemId)}
              >
                {/* Index number */}
                <span className="bcl-item-num">
                  {String(index + 1).padStart(2, '0')}
                </span>

                {/* Custom checkbox */}
                <div className={`bcl-checkbox ${isChecked ? 'checked' : ''}`}>
                  {isChecked && <span>✓</span>}
                </div>

                {/* Question text */}
                <span className="bcl-item-text">{item.descriptionC}</span>

                {/* Status badge */}
                <span className={`bcl-badge ${isChecked ? 'badge-ok' : 'badge-pending'}`}>
                  {isChecked ? 'VERIFIED' : 'PENDING'}
                </span>

                {/* Warning icon for unchecked items */}
                {!isChecked && (
                  <span className="bcl-warning" title="This item is not verified">⚠</span>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Submit Section */}
      {items.length > 0 && (
        <div className="bcl-footer">
          {/* Show success message after submit */}
          {submitted && (
            <div className="bcl-success">
              ✓ Checklist submitted successfully — {checkedCount}/{totalCount} items verified
            </div>
          )}

          {/* Warning if nothing is checked */}
          {checkedCount === 0 && (
            <div className="bcl-hint">
              ⚠ No items verified yet. Check the items that are in compliance.
            </div>
          )}

          <button
            className="bcl-submit-btn"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? 'Saving...' : `Submit Checklist (${checkedCount}/${totalCount})`}
          </button>
        </div>
      )}
    </div>
  )
}
