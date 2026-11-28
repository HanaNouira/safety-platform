import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { ChatProvider } from './context/ChatContext'
import { NotificationProvider } from './context/NotificationContext'
import Layout from './components/Layout/Layout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import LandingPage from './pages/LandingPage'
import SiteSelectorPage from './pages/SiteSelectorPage'
import DashboardPage from './pages/DashboardPage'
import BarriersPage from './pages/BarriersPage'
import ChecklistPage from './pages/ChecklistPage'
import UsersPage from './pages/UsersPage'
import BowtiePage from './pages/BowtiePage'
import ProfilePage from './pages/ProfilePage'
import AuditLogPage from './pages/AuditLogPage'
import AccountRequestsPage from './pages/AccountRequestsPage'
import AllChecklistsPage from './pages/AllChecklistsPage'
import CumulativeRiskPage from './pages/CumulativeRiskPage'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="loading-screen">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  return children
}

function PublicRoute({ children }) {
  const { user } = useAuth()
  if (user) return <Navigate to="/sites" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ChatProvider>
          <NotificationProvider>
          <BrowserRouter>
            <Routes>
              {/* Public pages */}
              <Route path="/" element={<PublicRoute><LoginPage /></PublicRoute>} />
              <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
              <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
              <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />

              {/* Protected pages — wrapped in Layout */}
              <Route path="/sites" element={<ProtectedRoute><SiteSelectorPage /></ProtectedRoute>} />
              <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="bowtie" element={<BowtiePage />} />
                <Route path="barriers" element={<BarriersPage />} />
                <Route path="barriers/:barrierId" element={<ChecklistPage />} />
                <Route path="checklist/:barrierId" element={<ChecklistPage />} />
                <Route path="checklists" element={<AllChecklistsPage />} />
                <Route path="cumulative-risk" element={<CumulativeRiskPage />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="audit" element={<AuditLogPage />} />
                <Route path="account-requests" element={<AccountRequestsPage />} />
                <Route index element={<Navigate to="/sites" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
          </NotificationProvider>
        </ChatProvider>
      </ToastProvider>
    </AuthProvider>
  )
}
