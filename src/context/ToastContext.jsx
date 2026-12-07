import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, AlertTriangle, Bell, X } from 'lucide-react'
import { uid } from '@/utils/id'

const ToastContext = createContext(null)

const ICONS = {
  success: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />,
  info: <Info className="h-5 w-5 shrink-0 text-brand-500" />,
  error: <AlertTriangle className="h-5 w-5 shrink-0 text-rose-500" />,
  reminder: <Bell className="h-5 w-5 shrink-0 text-amber-500" />,
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  /**
   * toast(message, type?, { action?: { label, onClick }, duration?, description? })
   * Toasts with an action (e.g. Undo) stay up longer.
   */
  const toast = useCallback(
    (message, type = 'success', opts = {}) => {
      const id = uid()
      const duration = opts.duration ?? (opts.action ? 6000 : 3500)
      setToasts((prev) => [...prev.slice(-3), { id, message, type, ...opts }])
      timers.current.set(id, setTimeout(() => dismiss(id), duration))
      return id
    },
    [dismiss],
  )

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none bottom-safe-4 fixed right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0" aria-live="polite">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, transition: { duration: 0.18 } }}
              className="card pointer-events-auto flex items-center gap-3 px-4 py-3 shadow-lift"
              role="status"
            >
              {ICONS[t.type] ?? ICONS.info}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{t.message}</p>
                {t.description && <p className="muted truncate text-xs">{t.description}</p>}
              </div>
              {t.action && (
                <button
                  onClick={() => {
                    t.action.onClick()
                    dismiss(t.id)
                  }}
                  className="shrink-0 rounded-lg px-2.5 py-1 text-sm font-semibold text-brand-600 hover:bg-brand-500/10 dark:text-brand-400"
                >
                  {t.action.label}
                </button>
              )}
              <button onClick={() => dismiss(t.id)} className="muted shrink-0 rounded-md p-1 hover:bg-slate-100 dark:hover:bg-white/5" aria-label="Dismiss">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
