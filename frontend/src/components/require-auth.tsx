import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/stores/auth-context'

export function RequireAuth() {
  const { user, isLoading } = useAuth()
  const loc = useLocation()

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
        Loading…
      </div>
    )
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: loc }} replace />
  }
  return <Outlet />
}
