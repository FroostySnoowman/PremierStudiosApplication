import { Link, NavLink, useNavigate } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/stores/auth-context'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium transition-colors hover:text-foreground ${isActive ? 'text-foreground' : 'text-muted-foreground'}`

export function MainNav() {
  const navigate = useNavigate()
  const { user, isAdmin, logout } = useAuth()

  return (
    <header className="border-b bg-card/80 backdrop-blur supports-[backdrop-filter]:bg-card/60">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4">
        <Link to="/" className="text-lg font-semibold tracking-tight">
          Premier Blog
        </Link>
        <nav className="hidden flex-1 items-center gap-4 sm:flex">
          <NavLink to="/" className={linkClass} end>
            Home
          </NavLink>
          {user ? (
            <>
              <NavLink to="/my-posts" className={linkClass}>
                My posts
              </NavLink>
              <NavLink to="/private-posts" className={linkClass}>
                Private
              </NavLink>
              <NavLink to="/export" className={linkClass}>
                Export
              </NavLink>
              {isAdmin ? (
                <NavLink to="/admin/posts" className={linkClass}>
                  Admin
                </NavLink>
              ) : null}
            </>
          ) : null}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'gap-2',
                )}
              >
                <span className="max-w-[120px] truncate">{user.username}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => navigate(`/u/${user.username}`)}>
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/settings')}>
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => logout()}>Log out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link
                to="/login"
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                Log in
              </Link>
              <Link to="/register" className={buttonVariants({ size: 'sm' })}>
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
