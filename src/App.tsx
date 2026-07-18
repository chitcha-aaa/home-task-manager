import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/useAuthStore'

import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { AppLayout } from '@/components/layout/AppLayout'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage'
import { HouseholdSelectorPage } from '@/features/household/pages/HouseholdSelectorPage'
import { CreateHouseholdPage } from '@/features/household/pages/CreateHouseholdPage'
import { JoinHouseholdPage } from '@/features/household/pages/JoinHouseholdPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { TaskListPage } from '@/features/tasks/pages/TaskListPage'
import { CreateTaskPage } from '@/features/tasks/pages/CreateTaskPage'
import { TaskDetail } from '@/features/tasks/pages/TaskDetailPage'
import { EditTask } from '@/features/tasks/pages/EditTaskPage'
import { ProfilePage } from '@/features/profile/pages/ProfilePage'
import { CalendarPage } from '@/features/calendar/pages/CalendarPage'
import { NotificationsPage } from '@/features/notifications/pages/NotificationsPage'
import { ReportsPage } from '@/features/reports/pages/ReportsPage'

// Placeholders for Phase 1 Pages
const Landing = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-linear-to-br from-blue-50 to-indigo-100 p-6 text-center">
    <h1 className="text-4xl font-bold tracking-tight text-indigo-900 sm:text-5xl mb-4">ระบบช่วยจัดการงานบ้าน</h1>
    <p className="text-lg text-slate-600 mb-8 max-w-md">แบ่งงานบ้าน มอบหมาย และติดตามสถานะงานร่วมกับครอบครัวหรือรูมเมทของคุณได้อย่างง่ายดาย</p>
    <a href="/login" className="inline-flex h-11 items-center justify-center rounded-lg bg-indigo-600 px-8 text-sm font-medium text-white shadow transition-colors hover:bg-indigo-700">
      เข้าสู่ระบบ
    </a>
  </div>
)

function App() {
  const { initialize } = useAuthStore()

  useEffect(() => {
    initialize()
  }, [initialize])

  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        
        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/households" element={<HouseholdSelectorPage />} />
            <Route path="/households/new" element={<CreateHouseholdPage />} />
            <Route path="/join/:inviteCode" element={<JoinHouseholdPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            
            {/* Household context routes */}
            <Route path="/h/:householdId/dashboard" element={<DashboardPage />} />
            <Route path="/h/:householdId/tasks" element={<TaskListPage />} />
            <Route path="/h/:householdId/tasks/new" element={<CreateTaskPage />} />
            <Route path="/h/:householdId/tasks/:taskId" element={<TaskDetail />} />
            <Route path="/h/:householdId/tasks/:taskId/edit" element={<EditTask />} />
            <Route path="/h/:householdId/calendar" element={<CalendarPage />} />
            <Route path="/h/:householdId/reports" element={<ReportsPage />} />
            {/* Add more Phase 1 routes here */}
          </Route>
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}

export default App
