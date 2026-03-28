import { useEffect } from 'react'
import { useAuth } from '@/stores/auth-context'

export function ThemeSync() {
  const { user } = useAuth()

  useEffect(() => {
    const pref = user?.preferences.theme ?? 'system'
    const root = document.documentElement
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark =
        pref === 'dark' || (pref === 'system' && mq.matches)
      root.classList.toggle('dark', dark)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [user?.preferences.theme])

  return null
}
