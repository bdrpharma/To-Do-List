import { useId } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'

/** Pill tab switcher with an animated active indicator. options: [{ value, label, count? }] */
export function Segmented({ options, value, onChange, className, size = 'md' }) {
  const id = useId()
  return (
    <div
      role="tablist"
      className={cn(
        'no-scrollbar inline-flex max-w-full overflow-x-auto rounded-xl bg-slate-100 p-1 dark:bg-white/5',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg font-medium transition-colors',
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
              active ? 'text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-ink-800"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative">{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={cn(
                  'relative rounded-md px-1.5 text-[11px] tabular-nums',
                  active ? 'bg-brand-500/10 text-brand-600 dark:text-brand-300' : 'bg-slate-200/70 dark:bg-white/5',
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
