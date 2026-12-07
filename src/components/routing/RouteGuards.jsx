import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { StorageScope } from '@/context/StorageScope'
import { ThemeProvider } from '@/context/ThemeContext'
import { AppDataProvider } from '@/context/AppDataContext'
import { NotificationProvider } from '@/context/NotificationContext'

export function SplashScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 dark:bg-ink-950" role="status" aria-label="Loading DayFlow">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 shadow-glow"
      >
        <motion.svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" animate={{ opacity: [0.6, 1, 0.6] }} transition={{ repeat: Infinity, duration: 1.4 }}>
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </motion.svg>
      </motion.div>
    </div>
  )
}

/**
 * Signed-in area. Everything below is scoped to the user: `key={user.id}` remounts every
 * provider when the account changes, so no state from one user can leak into another's view.
 */
export function ProtectedRoute() {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <SplashScreen />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />

  return (
    <StorageScope key={user.id} userId={user.id}>
      <ThemeProvider>
        <AppDataProvider>
          <NotificationProvider>
            <Outlet />
          </NotificationProvider>
        </AppDataProvider>
      </ThemeProvider>
    </StorageScope>
  )
}

/** Sign-in pages: signed-in users are sent on to where they were going (or the dashboard). */
export function PublicOnlyRoute() {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <SplashScreen />
  if (user) {
    const from = location.state?.from
    return <Navigate to={from ? `${from.pathname}${from.search ?? ''}` : '/'} replace />
  }
  return (
    <ThemeProvider>
      <Outlet />
    </ThemeProvider>
  )
}
