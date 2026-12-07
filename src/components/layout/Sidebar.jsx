import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronsLeft, X, LogOut } from 'lucide-react'
import { NAV_ITEMS } from '@/constants'
import { useAppData } from '@/context/AppDataContext'
import { todayKey } from '@/utils/date'
import { cn } from '@/utils/cn'
import { Logo } from './Logo'
import { useAuth } from '@/context/AuthContext'
import { useSignOut } from '@/hooks/useSignOut'
import { UserAvatar } from '@/components/auth/UserAvatar'

function NavItems({ collapsed, onNavigate }) {
  const { tasks } = useAppData()
  const openToday = tasks.filter((t) => !t.completed && t.dueDate && t.dueDate <= todayKey()).length

  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          onClick={onNavigate}
          title={collapsed ? label : undefined}
          className={({ isActive }) =>
            cn(
              'group relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
              collapsed && 'justify-center px-0',
              isActive
                ? 'text-brand-700 dark:text-white'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white',
            )
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-xl bg-brand-500/10 ring-1 ring-inset ring-brand-500/15 dark:bg-brand-500/15"
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                />
              )}
              <Icon className={cn('relative h-[18px] w-[18px] shrink-0', isActive && 'text-brand-600 dark:text-brand-400')} />
              {!collapsed && <span className="relative flex-1 truncate">{label}</span>}
              {!collapsed && to === '/tasks' && openToday > 0 && (
                <span className="relative rounded-md bg-brand-500 px-1.5 text-[11px] font-semibold tabular-nums text-white">
                  {openToday}
                </span>
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

function UserCard({ collapsed, onNavigate }) {
  const { user } = useAuth()
  const signOut = useSignOut()
  if (!user) return null
  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-2">
        <NavLink to="/settings#account" title={`${user.name} · ${user.email}`} aria-label="Account settings">
          <UserAvatar user={user} size={36} />
        </NavLink>
        <button onClick={signOut} className="muted grid h-9 w-9 place-items-center rounded-xl hover:bg-rose-500/10 hover:text-rose-600" aria-label="Sign out" title="Sign out">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white p-2.5 dark:border-white/[.06] dark:bg-ink-850">
      <NavLink to="/settings#account" onClick={onNavigate} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl" aria-label="Account settings">
        <UserAvatar user={user} size={36} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{user.name}</span>
          <span className="muted block truncate text-xs">{user.isDemo ? 'Demo account' : user.email}</span>
        </span>
      </NavLink>
      <button onClick={signOut} className="muted grid h-8 w-8 shrink-0 place-items-center rounded-lg hover:bg-rose-500/10 hover:text-rose-600" aria-label="Sign out" title="Sign out">
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  )
}

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  // Escape (and the Android back button, which sends Escape) closes the mobile drawer.
  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (e) => e.key === 'Escape' && onCloseMobile()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileOpen, onCloseMobile])

  return (
    <>
      {/* Desktop */}
      <motion.aside
        animate={{ width: collapsed ? 80 : 264 }}
        transition={{ type: 'spring', stiffness: 380, damping: 38 }}
        className="sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-200/70 bg-white/70 px-4 py-5 backdrop-blur-xl dark:border-white/[.06] dark:bg-ink-900/60 lg:flex"
      >
        <div className={cn('mb-8 flex items-center', collapsed ? 'justify-center' : 'justify-between px-1')}>
          <Logo collapsed={collapsed} />
        </div>
        {!collapsed && <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Menu</p>}
        <NavItems collapsed={collapsed} />
        <div className="mt-auto space-y-3">
          <UserCard collapsed={collapsed} />
          <button
            onClick={onToggleCollapse}
            className={cn(
              'flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5',
              collapsed && 'justify-center px-0',
            )}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <ChevronsLeft className={cn('h-[18px] w-[18px] transition-transform', collapsed && 'rotate-180')} />
            {!collapsed && 'Collapse'}
          </button>
        </div>
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden" data-mobile-drawer>
            <motion.div
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 400, damping: 40 }}
              className="pt-safe-5 pb-safe-5 relative flex h-full w-72 flex-col bg-white px-4 shadow-2xl dark:bg-ink-900"
            >
              <div className="mb-8 flex items-center justify-between px-1">
                <Logo />
                <button onClick={onCloseMobile} className="muted rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-white/5" aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <NavItems onNavigate={onCloseMobile} />
              <div className="mt-auto">
                <UserCard onNavigate={onCloseMobile} />
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
