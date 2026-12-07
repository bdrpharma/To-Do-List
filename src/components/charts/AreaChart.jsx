import { useId, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useElementWidth } from '@/hooks/useElementWidth'
import { ChartTooltip } from './Tooltip'

const PAD = { top: 12, right: 8, bottom: 24, left: 28 }

/** Smooth path through points using a monotone-ish cubic curve. */
function smoothPath(pts) {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    const cx = (x0 + x1) / 2
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`
  }
  return d
}

/**
 * Single-series area/line chart with a crosshair tooltip.
 * data: [{ label, value, title? }]. Values of null are skipped (gaps).
 */
export function AreaChart({
  data,
  height = 220,
  yMin = 0,
  yMax,
  yTicks,
  valueLabel = 'Value',
  formatValue = (v) => v,
  formatTick = (v) => v,
  labelEvery,
}) {
  const gid = useId().replace(/:/g, '')
  const [ref, width] = useElementWidth()
  const [hover, setHover] = useState(null)

  const max = yMax ?? Math.max(4, ...data.map((d) => d.value ?? 0))
  const ticks = yTicks ?? [yMin, (yMin + max) / 2, max]
  const innerW = Math.max(0, width - PAD.left - PAD.right)
  const innerH = height - PAD.top - PAD.bottom
  const every = labelEvery ?? Math.ceil(data.length / 8)

  const x = (i) => PAD.left + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
  const y = (v) => PAD.top + innerH - ((v - yMin) / (max - yMin || 1)) * innerH

  const { line, area } = useMemo(() => {
    const pts = data.map((d, i) => (d.value == null ? null : [x(i), y(d.value)])).filter(Boolean)
    const l = smoothPath(pts)
    const a = pts.length > 1 ? `${l} L${pts.at(-1)[0]},${PAD.top + innerH} L${pts[0][0]},${PAD.top + innerH} Z` : ''
    return { line: l, area: a }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, width, height, max, yMin])

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - rect.left - PAD.left
    const i = Math.round((px / innerW) * (data.length - 1))
    setHover(Math.max(0, Math.min(data.length - 1, i)))
  }

  const h = hover !== null ? data[hover] : null

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} className="overflow-visible" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
          <defs>
            <linearGradient id={`fill-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--brand-500))" stopOpacity="0.28" />
              <stop offset="100%" stopColor="rgb(var(--brand-500))" stopOpacity="0" />
            </linearGradient>
          </defs>

          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="stroke-slate-200/80 dark:stroke-white/[.06]" strokeDasharray="4 4" />
              <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-slate-400 text-[11px] tabular-nums">
                {formatTick(t)}
              </text>
            </g>
          ))}

          {data.map((d, i) =>
            (i % every === 0 && data.length - 1 - i >= every * 0.6) || i === data.length - 1 ? (
              <text key={i} x={x(i)} y={height - 6} textAnchor="middle" className="fill-slate-400 text-[11px]">
                {d.label}
              </text>
            ) : null,
          )}

          <motion.path d={area} fill={`url(#fill-${gid})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} />
          <motion.path
            d={line}
            fill="none"
            stroke="rgb(var(--brand-500))"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          />

          {h && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} className="stroke-slate-300 dark:stroke-white/20" />
              {h.value != null && (
                <circle cx={x(hover)} cy={y(h.value)} r="5" fill="rgb(var(--brand-500))" strokeWidth="2" className="stroke-white dark:stroke-ink-900" />
              )}
            </g>
          )}
        </svg>
      )}
      {h && (
        <ChartTooltip
          x={x(hover)}
          y={h.value != null ? y(h.value) : PAD.top + innerH / 2}
          title={h.title ?? h.label}
          rows={[{ label: valueLabel, value: h.value == null ? '—' : formatValue(h.value) }]}
        />
      )}
    </div>
  )
}
