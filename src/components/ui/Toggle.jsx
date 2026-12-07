import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors',
        checked ? 'bg-brand-500' : 'bg-slate-200 dark:bg-white/10',
      )}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 600, damping: 34 }}
        className={cn('h-5 w-5 rounded-full bg-white shadow', checked ? 'ml-auto' : '')}
      />
    </button>
  )
}
