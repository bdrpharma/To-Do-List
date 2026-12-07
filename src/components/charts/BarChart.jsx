import { useState } from 'react'
import { motion } from 'framer-motion'
import { ChartTooltip } from './Tooltip'
import { cn } from '@/utils/cn'

const niceMax = (v) => {
  if (v <= 4) return 4
  const step = Math.pow(10, Math.floor(Math.log10(v)))
  return Math.ceil(v / step) * step
}

/**
 * Single-series vertical bar chart.
 * data: [{ label, value, title? }] — `title` is the tooltip heading (defaults to label).
 */
export function BarChart({ data, height = 200, valueLabel = 'Value', highlightLast = false, labelEvery }) {
  const [hover, setHover] = useState(null)
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)))
  const ticks = [max, max / 2, 0]
  const every = labelEvery ?? Math.ceil(data.length / 10)

  return (
    <div className="flex gap-3">
      {/* Y axis */}
      <div className="flex flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-slate-400" style={{ height }}>
        {ticks.map((t) => (
          <span key={t} className="-translate-y-1/2 leading-none first:translate-y-0 last:translate-y-0">
            {Number.isInteger(t) ? t : t.toFixed(1)}
          </span>
        ))}
      </div>

      <div className="relative flex-1" style={{ height }} onMouseLeave={() => setHover(null)}>
        {/* Gridlines */}
        <div className="absolute inset-x-0 top-0 flex flex-col justify-between" style={{ height: height - 24 }}>
          {ticks.map((t) => (
            <div key={t} className="border-t border-dashed border-slate-200/80 dark:border-white/[.06]" />
          ))}
        </div>

        {/* Bars */}
        <div className="absolute inset-x-0 top-0 flex items-end gap-[3px] sm:gap-1.5" style={{ height: height - 24 }}>
          {data.map((d, i) => {
            const pct = max ? (d.value / max) * 100 : 0
            const active = hover === i
            const emphasized = highlightLast ? i === data.length - 1 : true
            return (
              <div
                key={d.label + i}
                className="group relative flex h-full flex-1 items-end justify-center"
                onMouseEnter={() => setHover(i)}
              >
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(pct, d.value > 0 ? 2 : 0)}%` }}
                  transition={{ duration: 0.6, delay: i * 0.02, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    'w-full max-w-[40px] rounded-t-[4px] transition-colors',
                    emphasized ? 'bg-brand-500' : 'bg-brand-500/35',
                    active && 'bg-brand-600 dark:bg-brand-400',
                  )}
                />
              </div>
            )
          })}
        </div>

        {/* X labels */}
        <div className="absolute inset-x-0 bottom-0 flex gap-[3px] sm:gap-1.5">
          {data.map((d, i) => (
            <span key={d.label + i} className="flex-1 truncate text-center text-[11px] text-slate-400">
              {i % every === 0 || i === data.length - 1 ? d.label : ''}
            </span>
          ))}
        </div>

        {hover !== null && (
          <ChartTooltip
            x={`${((hover + 0.5) / data.length) * 100}%`}
            y={(height - 24) * (1 - (max ? data[hover].value / max : 0))}
            title={data[hover].title ?? data[hover].label}
            rows={[{ label: valueLabel, value: data[hover].value }]}
          />
        )}
      </div>
    </div>
  )
}
