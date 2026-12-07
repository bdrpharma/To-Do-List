import { forwardRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Check, CheckCircle2, Eye, EyeOff, Info, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui'
import { PASSWORD_RULES, passwordStrength } from '@/auth'
import { cn } from '@/utils/cn'

/** Label + control + inline error, wired up with aria-invalid / aria-describedby. */
export function FormField({ id, label, error, hint, action, children }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="label mb-0">
          {label}
        </label>
        {action}
      </div>
      {children}
      <AnimatePresence initial={false}>
        {error ? (
          <motion.p
            key="err"
            id={`${id}-error`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-1.5 flex items-start gap-1 text-xs text-rose-600 dark:text-rose-400"
          >
            <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
            {error}
          </motion.p>
        ) : hint ? (
          <p className="muted mt-1.5 text-xs">{hint}</p>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

export const errorClass = (error) => error && 'border-rose-400 focus:border-rose-400 focus:ring-rose-500/15 dark:border-rose-500/60'

export const TextInput = forwardRef(function TextInput({ id, error, className, ...props }, ref) {
  return (
    <Input ref={ref} id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} className={cn('h-11', errorClass(error), className)} {...props} />
  )
})

export const PasswordInput = forwardRef(function PasswordInput({ id, error, className, ...props }, ref) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <input
        ref={ref}
        id={id}
        type={visible ? 'text' : 'password'}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn('field h-11 pr-11', errorClass(error), className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="muted absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/5 dark:hover:text-slate-200"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )
})

const BAR_COLORS = ['bg-rose-500', 'bg-rose-500', 'bg-amber-500', 'bg-emerald-500', 'bg-emerald-500']

/** Strength bar plus the rule checklist. */
export function PasswordStrength({ password }) {
  const { score, label } = passwordStrength(password)
  if (!password) return null
  return (
    <div className="mt-2.5 space-y-2" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors', i < Math.max(1, score) ? BAR_COLORS[score] : 'bg-slate-200 dark:bg-white/10')} />
          ))}
        </div>
        <span className="muted w-16 text-right text-xs font-medium">{label}</span>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
        {PASSWORD_RULES.map((r) => {
          const met = r.test(password)
          return (
            <li key={r.id} className={cn('flex items-center gap-1.5 text-xs', met ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400')}>
              <Check className={cn('h-3 w-3', !met && 'opacity-30')} />
              {r.label}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Banner for form-level messages. */
export function FormAlert({ type = 'error', children }) {
  const styles = {
    error: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300',
    info: 'border-brand-200 bg-brand-50 text-brand-800 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-brand-200',
  }
  const Icon = type === 'error' ? AlertCircle : type === 'success' ? CheckCircle2 : Info
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      role={type === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm', styles[type])}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </motion.div>
  )
}

export function SubmitButton({ loading, children, className, ...props }) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      type="submit"
      disabled={loading}
      aria-busy={loading}
      className={cn(
        'flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-brand-500 to-brand-600 text-sm font-semibold text-white shadow-glow transition hover:to-brand-700 disabled:cursor-wait disabled:opacity-80',
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </motion.button>
  )
}
