import { useMemo, useState } from 'react'
import { useElementWidth } from '@/hooks/useElementWidth'
import { MOODS, moodOf } from '@/constants'
import { addDays, formatShort, startOfWeek, toKey, formatWeekday } from '@/utils/date'
import { ChartTooltip } from './Tooltip'

const GAP = 3

/** GitHub-style calendar heatmap of daily mood over the last `weeks` weeks. */
export function MoodHeatmap({ moods, weeks = 16, weekStartsOn = 1 }) {
  const [hover, setHover] = useState(null)
  const [wrapRef, width] = useElementWidth()
  // Cells grow to fill the card, within readable bounds.
  const CELL = Math.max(10, Math.min(24, Math.floor((width - 28) / weeks) - GAP))

  const onEnter = (e, cell) => {
    if (cell.future) return
    const box = wrapRef.current.getBoundingClientRect()
    const r = e.currentTarget.getBoundingClientRect()
    setHover({ cell, x: r.left - box.left + r.width / 2, y: r.top - box.top })
  }

  const columns = useMemo(() => {
    const start = addDays(startOfWeek(new Date(), weekStartsOn), -(weeks - 1) * 7)
    const today = toKey()
    return Array.from({ length: weeks }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => {
        const date = addDays(start, w * 7 + d)
        const key = toKey(date)
        return { key, date, future: key > today, entry: moods[key] }
      }),
    )
  }, [moods, weeks, weekStartsOn])

  const dayLabels = Array.from({ length: 7 }, (_, d) => formatWeekday(addDays(startOfWeek(new Date(), weekStartsOn), d), 'narrow'))

  return (
    <div ref={wrapRef} className="relative">
      <div className="overflow-x-auto pb-1" onMouseLeave={() => setHover(null)}>
        <div className="flex gap-2">
          <div className="flex flex-col pt-5 text-[10px] text-slate-400" style={{ gap: GAP }}>
            {dayLabels.map((l, i) => (
              <span key={i} className="leading-none" style={{ height: CELL, lineHeight: `${CELL}px` }}>
                {i % 2 === 0 ? l : ''}
              </span>
            ))}
          </div>
          <div className="relative">
            <div className="flex h-5 text-[10px] text-slate-400" style={{ gap: GAP }}>
              {columns.map((col, w) => {
                const first = col[0].date
                const showMonth = w === 0 || first.getDate() <= 7
                return (
                  <span key={w} style={{ width: CELL }} className="whitespace-nowrap">
                    {showMonth ? first.toLocaleString(undefined, { month: 'short' }) : ''}
                  </span>
                )
              })}
            </div>
            <div className="flex" style={{ gap: GAP }}>
              {columns.map((col, w) => (
                <div key={w} className="flex flex-col" style={{ gap: GAP }}>
                  {col.map((cell) => (
                    <div
                      key={cell.key}
                      onMouseEnter={(e) => onEnter(e, cell)}
                      className="rounded-[4px] transition-transform hover:scale-125"
                      style={{
                        width: CELL,
                        height: CELL,
                        background: cell.future ? 'transparent' : cell.entry ? moodOf(cell.entry.value).color : 'var(--mood-empty)',
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {hover && (
        <ChartTooltip
          x={hover.x}
          y={hover.y}
          title={formatShort(hover.cell.date)}
          rows={[
            hover.cell.entry
              ? {
                  label: `${moodOf(hover.cell.entry.value).emoji} ${moodOf(hover.cell.entry.value).label}`,
                  value: `${hover.cell.entry.value}/5`,
                  color: moodOf(hover.cell.entry.value).color,
                }
              : { label: 'No check-in', value: '' },
          ]}
        />
      )}

      {/* Legend: the scale is diverging, so show every step with its name. */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
        {MOODS.map((m) => (
          <span key={m.value} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[3px]" style={{ background: m.color }} />
            {m.label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[3px]" style={{ background: 'var(--mood-empty)' }} />
          No entry
        </span>
      </div>
    </div>
  )
}
