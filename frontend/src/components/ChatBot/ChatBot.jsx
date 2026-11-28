import React, { useState, useRef, useEffect } from 'react'
import { aiAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import './ChatBot.css'

// Render a single line with **bold** support
function renderInline(text) {
  const parts = text.split(/\*\*(.+?)\*\*/g)
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i}>{part}</strong> : part
  )
}

// Render full message text with markdown-like formatting
function MessageContent({ text }) {
  const lines = text.split('\n')
  const elements = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (trimmed === '') {
      elements.push(<div key={i} style={{ height: '6px' }} />)
    } else if (/^\d+\.\s/.test(trimmed)) {
      const num = trimmed.match(/^(\d+)\.\s/)[1]
      const content = trimmed.replace(/^\d+\.\s/, '')
      elements.push(
        <div key={i} className="chat-list-item">
          <span className="chat-list-num">{num}.</span>
          <span>{renderInline(content)}</span>
        </div>
      )
    } else if (/^[-•]\s/.test(trimmed)) {
      const content = trimmed.replace(/^[-•]\s/, '')
      elements.push(
        <div key={i} className="chat-list-item">
          <span className="chat-list-bullet">•</span>
          <span>{renderInline(content)}</span>
        </div>
      )
    } else {
      elements.push(
        <p key={i} className="chat-para">{renderInline(trimmed)}</p>
      )
    }
    i++
  }

  return <div className="chat-content">{elements}</div>
}

export default function ChatBot({ open, onClose, barrierName, barrierType, checklistItems, safetyContext, deviations, pendingQuestion, onPendingQuestionSent, isAdmin }) {
  const { getEffectiveSiteName, getEffectiveSiteId, selectedSiteId } = useAuth()
  const siteName = getEffectiveSiteName()

  const getWelcomeMessage = () => ({
    role: 'assistant',
    text: `APO AI online — 🏭 **${siteName}**. I can help you analyze risk levels, explain barrier statuses, interpret checklists, and provide safety recommendations for this site. How can I assist?`
  })

  const [messages, setMessages]     = useState([getWelcomeMessage()])
  const [input, setInput]           = useState('')
  const [loading, setLoading]       = useState(false)
  const [streaming, setStreaming]   = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [uploading, setUploading]   = useState(false)
  const [uploadMsg, setUploadMsg]   = useState('')
  const [documents, setDocuments]   = useState([])
  const fileRef = useRef(null)
  const bottomRef = useRef(null)

  const hasContext = !!(barrierName && checklistItems?.length > 0)

  // Reset chat when site changes
  useEffect(() => {
    setMessages([getWelcomeMessage()])
  }, [selectedSiteId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Auto-send pending question when chatbot opens
  useEffect(() => {
    if (open && pendingQuestion && !loading) {
      // Small delay to let the chatbot render first
      const timer = setTimeout(() => {
        sendMessageText(pendingQuestion)
        if (onPendingQuestionSent) onPendingQuestionSent()
      }, 300)
      return () => clearTimeout(timer)
    }
  }, [open, pendingQuestion])

  // Load document list when upload panel opens
  useEffect(() => {
    if (showUpload) loadDocuments()
  }, [showUpload])

  const loadDocuments = async () => {
    try {
      const res = await fetch('http://localhost:9095/api/ai/documents', {
        headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` }
      })
      const data = await res.json()
      setDocuments(data.documents || [])
    } catch { setDocuments([]) }
  }

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setUploadMsg('')
    const formData = new FormData()
    formData.append('file', file)
    try {
      const res = await fetch('http://localhost:9095/api/ai/upload-document', {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` },
        body: formData
      })
      const data = await res.json()
      if (res.ok) {
        setUploadMsg(`✅ "${data.doc_name}" indexed — ${data.chunks} passages ready`)
        loadDocuments()
      } else {
        setUploadMsg(`❌ ${data.detail || 'Upload failed'}`)
      }
    } catch (err) {
      setUploadMsg('❌ Upload failed. Make sure the AI service is running.')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleDeleteDoc = async (docId) => {
    try {
      await fetch(`http://localhost:9095/api/ai/documents/${docId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` }
      })
      loadDocuments()
    } catch {}
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!input.trim() || loading) return
    await sendMessageText(input)
    setInput('')
  }

  const sendMessageText = async (question) => {
    if (!question.trim() || loading) return

    const userMsg = { role: 'user', text: question }
    setMessages(p => [...p, userMsg])
    setLoading(true)
    setStreaming(true)

    try {
      const response = await fetch('http://localhost:8000/api/ai/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: question,
          barrierName: barrierName || null,
          context: hasContext ? 'checklist' : 'general',
          checklistItems: checklistItems || [],
          safetyContext: safetyContext ? { ...safetyContext, siteName } : { siteName },
          deviations: deviations || [],
          conversationHistory: messages.slice(1).map(m => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            text: typeof m.text === 'string' ? m.text : ''
          }))
        })
      })

      if (!response.ok) throw new Error('Stream request failed')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let messageAdded = false  // track if we've added the assistant message yet

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop()

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') break
          try {
            const parsed = JSON.parse(data)
            if (parsed.token) {
              if (!messageAdded) {
                // Add the assistant message only on first token
                setMessages(p => [...p, { role: 'assistant', text: parsed.token }])
                messageAdded = true
                setStreaming(false)
              } else {
                setMessages(p => {
                  const updated = [...p]
                  const last = updated[updated.length - 1]
                  if (last.role === 'assistant') {
                    updated[updated.length - 1] = { ...last, text: last.text + parsed.token }
                  }
                  return updated
                })
              }
            }
          } catch {}
        }
      }

      // If no tokens received at all (empty response)
      if (!messageAdded) {
        setMessages(p => [...p, {
          role: 'assistant',
          text: 'Sorry, the AI assistant is currently unavailable. Please make sure the AI service is running.'
        }])
      }
    } catch (err) {
      setMessages(p => [...p, {
        role: 'assistant',
        text: 'Sorry, the AI assistant is currently unavailable. Please make sure the AI service is running.'
      }])
    } finally {
      setLoading(false)
      setStreaming(false)
    }
  }

  if (!open) return null

  return (
    <div className="chatbot-panel">
      <div className="chatbot-header">
        <div className="chatbot-title">
          <div className="chatbot-icon-wrap">
            <img src="/chat2.png" alt="APO AI" className="chatbot-icon-img" />
          </div>
          <div>
            <div className="chatbot-name">APO AI</div>
            <div className="chatbot-status">
              <span className="status-dot-chat" />
              Online
            </div>
          </div>
        </div>
        <div style={{display:'flex', gap:'6px', alignItems:'center'}}>
          {isAdmin && (
            <button
              className={`chatbot-upload-btn ${showUpload ? 'active' : ''}`}
              onClick={() => setShowUpload(p => !p)}
              title="Manage knowledge documents"
            >
              📄
            </button>
          )}
          <button className="chatbot-close" onClick={onClose}>✕</button>
        </div>
      </div>

      {/* Document upload panel */}
      {showUpload && (
        <div className="chatbot-upload-panel">
          <div className="chatbot-upload-title">📚 Knowledge Documents</div>
          <p className="chatbot-upload-desc">Upload PDF documents to enhance AI responses with your facility's safety procedures.</p>

          <label className={`chatbot-upload-label ${uploading ? 'disabled' : ''}`}>
            {uploading ? '⏳ Indexing...' : '+ Upload PDF'}
            <input
              ref={fileRef}
              type="file"
              accept=".pdf"
              onChange={handleUpload}
              disabled={uploading}
              style={{display:'none'}}
            />
          </label>

          {uploadMsg && <div className="chatbot-upload-msg">{uploadMsg}</div>}

          {documents.length > 0 && (
            <div className="chatbot-doc-list">
              {documents.map(doc => (
                <div key={doc.doc_id} className="chatbot-doc-item">
                  <div>
                    <div className="chatbot-doc-name">📄 {doc.doc_name}</div>
                    <div className="chatbot-doc-meta">{doc.chunks} passages indexed</div>
                  </div>
                  <button className="chatbot-doc-delete" onClick={() => handleDeleteDoc(doc.doc_id)}>🗑</button>
                </div>
              ))}
            </div>
          )}
          {documents.length === 0 && !uploading && (
            <div className="chatbot-doc-empty">No documents indexed yet.</div>
          )}
        </div>
      )}

      <div className="chatbot-messages">
        {hasContext && (
          <div className="chat-context-banner">
            <span className="chat-context-icon">📋</span>
            <div>
              <div className="chat-context-title">{barrierName}</div>
              <div className="chat-context-sub">
                {checklistItems.filter(i => i.checked).length}/{checklistItems.length} items verified
                {safetyContext?.barrierRisk > 0 && (
                  <span style={{marginLeft: '8px', fontWeight: 700, color:
                    safetyContext.barrierColor === 'RED' ? '#EF4444' :
                    safetyContext.barrierColor === 'AMBER' ? '#F97316' : '#16A34A'
                  }}>
                    · {safetyContext.barrierRisk}% {safetyContext.barrierColor}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`chat-msg ${msg.role}`}>
            {msg.role === 'assistant' && <img src="/chat2.png" alt="AI" className="msg-icon-img" />}
            <div className="msg-bubble">
              {msg.role === 'assistant'
                ? <>
                    <MessageContent text={msg.text} />
                    {loading && i === messages.length - 1 && (
                      <span className="streaming-cursor" />
                    )}
                  </>
                : msg.text
              }
            </div>
          </div>
        ))}
        {streaming && (
          <div className="chat-msg assistant">
            <img src="/chat2.png" alt="AI" className="msg-icon-img" />
            <div className="msg-bubble typing">
              <span /><span /><span />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} className="chatbot-input-row">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={hasContext ? `Ask about ${barrierName} checklist...` : 'Ask about risk, barriers, checklists...'}
          className="chatbot-input"
          disabled={loading}
        />
        <button type="submit" className="chatbot-send" disabled={loading || !input.trim()}>
          ➤
        </button>
      </form>
    </div>
  )
}
