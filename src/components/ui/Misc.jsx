import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{title}</h1>
        {description && <p className="muted mt-1 text-sm">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      {Icon && (
        <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500/15 to-brand-500/5 text-brand-500">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <p className="font-semibold">{title}</p>
      {description && <p className="muted mt-1 max-w-xs text-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** KPI tile: one headline number with an optional delta and caption. */
export function StatCard({ icon: Icon, label, value, caption, trend, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2 }}
      className="card group relative overflow-hidden p-5 transition-shadow hover:shadow-lift"
    >
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-brand-500/10 blur-2xl transition-opacity group-hover:opacity-100 dark:bg-brand-500/15" />
      <div className="relative flex items-center justify-between">
        <p className="muted text-sm font-medium">{label}</p>
        {Icon && (
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
            <Icon className="h-[18px] w-[18px]" />
          </span>
        )}
      </div>
      <p className="relative mt-3 text-[28px] font-bold leading-none tracking-tight tabular-nums">{value}</p>
      <div className="relative mt-2 flex items-center gap-2 text-xs">
        {trend !== undefined && trend !== null && (
          <span
            className={cn(
              'rounded-md px-1.5 py-0.5 font-semibold tabular-nums',
              trend >= 0 ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
            )}
          >
            {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%
          </span>
        )}
        {caption && <span className="muted">{caption}</span>}
      </div>
    </motion.div>
  )
}

export function Skeleton({ className }) {
  return (
    <div
      className={cn(
        'animate-shimmer rounded-lg bg-[linear-gradient(90deg,theme(colors.slate.100),theme(colors.slate.200),theme(colors.slate.100))] bg-[length:200%_100%] dark:bg-[linear-gradient(90deg,#151926,#1b2030,#151926)]',
        className,
      )}
    />
  )
}
