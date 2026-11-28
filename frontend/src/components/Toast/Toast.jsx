import React, { useEffect } from 'react'
import './Toast.css'

/**
 * Toast notification component
 * Props: message, type ('success'|'error'|'info'), onClose
 */
export default function Toast({ message, type = 'success', onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3500)
    return () => clearTimeout(timer)
  }, [onClose])

  const icons = { success: '✓', error: '⚠', info: 'ℹ' }

  return (
    <div className={`toast toast-${type}`}>
      <span className="toast-icon">{icons[type]}</span>
      <span className="toast-message">{message}</span>
      <button className="toast-close" onClick={onClose}>✕</button>
    </div>
  )
}
