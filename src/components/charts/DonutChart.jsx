import { useState } from 'react'
import { motion } from 'framer-motion'

/**
 * Donut with a 2px surface gap between segments and an always-visible legend.
 * segments: [{ label, value, color }]
 */
export function DonutChart({ segments, size = 160, stroke = 18, centerLabel, centerValue, stacked = false }) {
  const [hover, setHover] = useState(null)
  const total = segments.reduce((s, x) => s + x.value, 0)
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const gap = total && segments.filter((s) => s.value > 0).length > 1 ? 3 : 0

  let offset = 0
  const arcs = segments.map((s) => {
    const len = total ? (s.value / total) * c : 0
    const arc = { ...s, len: Math.max(0, len - gap), offset }
    offset += len
    return arc
  })

  const active = hover !== null ? segments[hover] : null

  return (
    <div className={stacked ? 'flex flex-col items-center gap-5' : 'flex flex-col items-center gap-5 sm:flex-row sm:gap-6'}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-slate-100 dark:stroke-white/5" />
          {arcs.map((a, i) =>
            a.len > 0 ? (
              <motion.circle
                key={a.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={a.color}
                strokeWidth={hover === i ? stroke + 4 : stroke}
                strokeDasharray={`${a.len} ${c - a.len}`}
                initial={{ strokeDashoffset: -a.offset + a.len, opacity: 0 }}
                animate={{ strokeDashoffset: -a.offset, opacity: hover === null || hover === i ? 1 : 0.35 }}
                transition={{ duration: 0.8, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                className="cursor-pointer transition-[stroke-width]"
              />
            ) : null,
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-2xl font-bold tabular-nums">{active ? active.value : centerValue ?? total}</p>
            <p className="muted text-xs">{active ? active.label : centerLabel}</p>
          </div>
        </div>
      </div>

      <ul className="w-full space-y-2 text-sm">
        {segments.map((s, i) => (
          <li
            key={s.label}
            className="flex items-center justify-between gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-slate-50 dark:hover:bg-white/[.03]"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <span className="flex items-center gap-2 whitespace-nowrap text-slate-600 dark:text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
            <span className="font-semibold tabular-nums">
              {s.value}
              <span className="muted ml-1.5 text-xs font-normal">{total ? Math.round((s.value / total) * 100) : 0}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
