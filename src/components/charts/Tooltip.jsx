import { motion } from 'framer-motion'

/** Floating chart tooltip, positioned in the chart's own coordinate box. */
export function ChartTooltip({ x, y, title, rows }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.12 }}
      className="pointer-events-none absolute z-20 min-w-[112px] -translate-x-1/2 -translate-y-full rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-lift backdrop-blur dark:border-white/10 dark:bg-ink-850/95"
      style={{ left: x, top: y - 10 }}
    >
      <p className="mb-1 font-semibold text-slate-900 dark:text-white">{title}</p>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1.5">
            {r.color && <span className="h-2 w-2 rounded-full" style={{ background: r.color }} />}
            {r.label}
          </span>
          <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{r.value}</span>
        </div>
      ))}
    </motion.div>
  )
}
