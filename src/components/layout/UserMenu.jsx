import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { LogOut, Settings, UserRound } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useSignOut } from '@/hooks/useSignOut'
import { UserAvatar } from '@/components/auth/UserAvatar'

const memberSince = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : '')

/** Avatar button in the top bar with the signed-in user's details and sign-out. */
export function UserMenu() {
  const { user } = useAuth()
  const signOut = useSignOut()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!user) return null
  const go = (path) => {
    setOpen(false)
    navigate(path)
  }

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} className="rounded-xl transition hover:opacity-90" aria-label={`Account menu for ${user.name}`} aria-expanded={open} aria-haspopup="menu">
        <UserAvatar user={user} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            role="menu"
            className="card absolute right-0 top-12 z-50 w-72 origin-top-right overflow-hidden shadow-lift"
          >
            <div className="flex items-center gap-3 border-b border-slate-100 p-4 dark:border-white/5">
              <UserAvatar user={user} size={44} />
              <div className="min-w-0">
                <p className="truncate font-semibold" data-testid="user-menu-name">
                  {user.name}
                </p>
                <p className="muted truncate text-xs" data-testid="user-menu-email">
                  {user.email}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                  {user.isDemo && <span className="rounded bg-brand-500/10 px-1.5 py-px font-semibold text-brand-600 dark:text-brand-400">Demo account</span>}
                  Member since {memberSince(user.createdAt)}
                </p>
              </div>
            </div>
            <div className="p-1.5">
              <button role="menuitem" onClick={() => go('/settings#account')} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-white/5">
                <UserRound className="h-4 w-4 text-slate-400" /> Profile & account
              </button>
              <button role="menuitem" onClick={() => go('/settings')} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-white/5">
                <Settings className="h-4 w-4 text-slate-400" /> Settings
              </button>
              <button
                role="menuitem"
                onClick={() => {
                  setOpen(false)
                  signOut()
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
