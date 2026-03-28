import { Outlet } from 'react-router-dom'
import { MainNav } from '@/components/main-nav'
import { ThemeSync } from '@/components/theme-sync'

export function RootLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <ThemeSync />
      <MainNav />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
