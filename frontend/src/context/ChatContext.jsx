import React, { createContext, useContext, useState } from 'react'

const ChatContext = createContext(null)

export function ChatProvider({ children }) {
  const [chatContext, setChatContext] = useState(null)
  const [pendingQuestion, setPendingQuestion] = useState(null)
  // pendingQuestion: string — auto-sent when chatbot opens

  /**
   * Open the chatbot and pre-fill a question.
   * Called from ChecklistPage "Ask AI" button.
   */
  const askAI = (question) => {
    setPendingQuestion(question)
  }

  const clearPendingQuestion = () => setPendingQuestion(null)

  return (
    <ChatContext.Provider value={{
      chatContext,
      setChatContext,
      pendingQuestion,
      askAI,
      clearPendingQuestion,
    }}>
      {children}
    </ChatContext.Provider>
  )
}

export function useChatContext() {
  return useContext(ChatContext)
}
