import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store/useAuthStore'
import { Skeleton } from '@/components/ui/LoadingSkeleton'

export function ProtectedRoute() {
  const { user, profile, loading } = useAuthStore()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Skeleton className="h-12 w-12 rounded-full" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  // หากผู้ใช้เข้าสู่ระบบแล้ว แต่ยังไม่ได้กรอกชื่อจริง/ชื่อโปรไฟล์ ให้พาไปหน้าตั้งค่าโปรไฟล์ก่อน
  if (user && !profile?.full_name && location.pathname !== '/profile') {
    return <Navigate to="/profile" replace />
  }

  return <Outlet />
}
