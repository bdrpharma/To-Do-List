import { motion } from 'framer-motion'
import { MOODS } from '@/constants'
import { cn } from '@/utils/cn'

/** Row of emoji mood buttons. Each carries its label, so color is never the only cue. */
export function MoodPicker({ value, onChange, size = 'md' }) {
  const big = size === 'lg'
  return (
    <div className={cn('grid grid-cols-5', big ? 'gap-2 sm:gap-3' : 'gap-1.5')}>
      {MOODS.map((m) => {
        const active = value === m.value
        return (
          <motion.button
            key={m.value}
            type="button"
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => onChange(active ? null : m.value)}
            aria-pressed={active}
            className={cn(
              'relative flex flex-col items-center gap-1 rounded-2xl border transition-colors',
              big ? 'py-4' : 'py-2.5',
              active
                ? 'border-transparent bg-white shadow-lift dark:bg-ink-800'
                : 'border-slate-200/70 hover:bg-slate-50 dark:border-white/[.06] dark:hover:bg-white/[.03]',
            )}
            style={active ? { boxShadow: `0 0 0 2px ${m.color}` } : undefined}
          >
            <motion.span
              animate={{ scale: active ? 1.15 : 1 }}
              className={cn('leading-none', big ? 'text-3xl sm:text-4xl' : 'text-2xl', !active && value && 'opacity-50 grayscale-[40%]')}
            >
              {m.emoji}
            </motion.span>
            <span className={cn('text-[11px] font-medium', active ? 'text-slate-900 dark:text-white' : 'muted')}>{m.label}</span>
          </motion.button>
        )
      })}
    </div>
  )
}
