import { NavLink, Outlet } from 'react-router-dom'

const tab = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground hover:text-foreground'
  }`

export function AdminLayout() {
  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-1 border-b pb-2">
        <NavLink to="/admin/posts" className={tab}>
          Posts
        </NavLink>
        <NavLink to="/admin/users" className={tab}>
          Users
        </NavLink>
        <NavLink to="/admin/activity" className={tab}>
          Activity
        </NavLink>
        <NavLink to="/admin/settings" className={tab}>
          Settings
        </NavLink>
      </nav>
      <Outlet />
    </div>
  )
}
