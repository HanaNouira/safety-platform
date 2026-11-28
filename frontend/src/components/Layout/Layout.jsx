import React, { useState, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import ChatBot from '../ChatBot/ChatBot'
import { useChatContext } from '../../context/ChatContext'
import { useAuth } from '../../context/AuthContext'
import './Layout.css'

export default function Layout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const { chatContext, pendingQuestion, clearPendingQuestion } = useChatContext()
  const { user } = useAuth()
  const role = user?.role?.toUpperCase()
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN'

  // Auto-open chatbot when askAI() is called from any page
  useEffect(() => {
    if (pendingQuestion) {
      setChatOpen(true)
    }
  }, [pendingQuestion])

  return (
    <div className={`layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(p => !p)} />
      <div className="layout-main">
        <TopBar onChatToggle={() => setChatOpen(p => !p)} />
        <main className="layout-content">
          <Outlet />
        </main>
      </div>
      <ChatBot
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        barrierName={chatContext?.barrierName}
        barrierType={chatContext?.barrierType}
        checklistItems={chatContext?.items}
        safetyContext={chatContext?.safetyContext}
        deviations={chatContext?.deviations}
        pendingQuestion={pendingQuestion}
        onPendingQuestionSent={clearPendingQuestion}
        isAdmin={isAdmin}
      />
    </div>
  )
}
