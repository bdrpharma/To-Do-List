import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlarmClock, AlertTriangle, Bell, BellOff, CheckCheck, Info, Trash2, X } from 'lucide-react'
import { useNotifications } from '@/context/NotificationContext'
import { cn } from '@/utils/cn'

const ICON = {
  reminder: { icon: AlarmClock, cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  overdue: { icon: AlertTriangle, cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400' },
  info: { icon: Info, cls: 'bg-brand-500/10 text-brand-600 dark:text-brand-400' },
}

const timeAgo = (iso) => {
  const s = Math.round((Date.now() - new Date(iso)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export function NotificationBell() {
  const { items, unread, markRead, markAllRead, remove, clear, openTask } = useNotifications()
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

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
      >
        <Bell className="h-[18px] w-[18px]" />
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-slate-50 dark:ring-ink-950"
            >
              {unread > 9 ? '9+' : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="card fixed inset-x-3 top-16 z-50 origin-top-right overflow-hidden shadow-lift sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96"
            role="dialog"
            aria-label="Notifications"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/5">
              <p className="font-semibold">Notifications</p>
              <div className="flex items-center gap-1">
                {unread > 0 && (
                  <button onClick={markAllRead} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand-600 hover:bg-brand-500/10 dark:text-brand-400">
                    <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                  </button>
                )}
                {items.length > 0 && (
                  <button onClick={clear} className="muted rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-white/5" aria-label="Clear all notifications" title="Clear all">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            <div className="max-h-[60vh] overflow-y-auto">
              {items.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <BellOff className="h-6 w-6 text-slate-300 dark:text-slate-600" />
                  <p className="mt-2 text-sm font-medium">You’re all caught up</p>
                  <p className="muted mt-0.5 text-xs">Reminders and overdue alerts will show up here.</p>
                </div>
              ) : (
                <ul>
                  <AnimatePresence initial={false}>
                    {items.map((n) => {
                      const { icon: Icon, cls } = ICON[n.type] ?? ICON.info
                      return (
                        <motion.li key={n.id} layout exit={{ opacity: 0, height: 0 }} className="group relative border-b border-slate-100 last:border-0 dark:border-white/5">
                          <button
                            onClick={() => {
                              markRead(n.id)
                              if (n.taskId) {
                                openTask(n.taskId)
                                setOpen(false)
                              }
                            }}
                            className={cn('flex w-full gap-3 px-4 py-3 pr-10 text-left transition hover:bg-slate-50 dark:hover:bg-white/[.03]', !n.read && 'bg-brand-500/[.04]')}
                          >
                            <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-lg', cls)}>
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium">{n.title}</span>
                              {n.body && <span className="muted block text-xs">{n.body}</span>}
                              <span className="mt-0.5 block text-[11px] text-slate-400">{timeAgo(n.createdAt)}</span>
                            </span>
                            {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-label="Unread" />}
                          </button>
                          <button
                            onClick={() => remove(n.id)}
                            className="muted absolute right-2 top-2 rounded-md p-1 opacity-0 transition hover:bg-slate-100 group-hover:opacity-100 focus:opacity-100 dark:hover:bg-white/5"
                            aria-label="Dismiss notification"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </motion.li>
                      )
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
