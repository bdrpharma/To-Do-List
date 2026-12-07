import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'

/** Round animated checkbox used for tasks. */
export function Checkbox({ checked, onChange, label, className }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        'grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors',
        checked
          ? 'border-brand-500 bg-brand-500'
          : 'border-slate-300 hover:border-brand-400 dark:border-slate-600 dark:hover:border-brand-400',
        className,
      )}
    >
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none">
        <motion.path
          d="M3.5 8.5l3 3 6-7"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ duration: 0.25 }}
        />
      </svg>
    </button>
  )
}
