import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import { Client } from '@stomp/stompjs'
import { useAuth } from './AuthContext'

const NotificationContext = createContext(null)

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const clientRef = useRef(null)
  const { user } = useAuth()

  useEffect(() => {
    if (!user) return
    const role = user.role?.toUpperCase()
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') return

    const client = new Client({
      brokerURL: `ws://${window.location.hostname}:9095/ws/websocket`,
      reconnectDelay: 5000,
      onConnect: () => {
        console.log('[ws] Connected to notifications, role:', role)

        if (role === 'SUPER_ADMIN') {
          client.subscribe('/topic/notifications/superadmin', (message) => {
            const notification = JSON.parse(message.body)
            addNotification(notification)
          })
        }

        if (role === 'ADMIN') {
          client.subscribe('/topic/notifications/admin', (message) => {
            const notification = JSON.parse(message.body)
            // Filter: only show notifications for my site
            const notifSiteId = notification.siteId
            if (!notifSiteId || notifSiteId === 0 || notifSiteId === user.siteId) {
              addNotification(notification)
            }
          })
        }
      },
      onDisconnect: () => {
        console.log('[ws] Disconnected')
      },
      onStompError: (frame) => {
        console.log('[ws] STOMP error', frame.headers?.message)
      }
    })

    client.activate()
    clientRef.current = client

    return () => {
      if (clientRef.current) {
        clientRef.current.deactivate()
      }
    }
  }, [user])

  const addNotification = (notification) => {
    const enriched = { ...notification, id: Date.now() + Math.random(), read: false }
    setNotifications(prev => [enriched, ...prev].slice(0, 50)) // Keep last 50
    setUnreadCount(prev => prev + 1)
  }

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    setUnreadCount(0)
  }

  const clearNotifications = () => {
    setNotifications([])
    setUnreadCount(0)
  }

  return (
    <NotificationContext.Provider value={{
      notifications, unreadCount, markAllRead, clearNotifications
    }}>
      {children}
    </NotificationContext.Provider>
  )
}

export const useNotifications = () => useContext(NotificationContext)
