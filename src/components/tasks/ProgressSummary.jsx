import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, CalendarRange, Flame, Sun } from 'lucide-react'
import { addDays, startOfWeek, toKey, todayKey } from '@/utils/date'
import { streak } from '@/utils/stats'
import { isOverdueNow } from '@/utils/tasks'
import { cn } from '@/utils/cn'

function Tile({ icon: Icon, label, value, sub, pct, tone = 'brand', action, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35 }}
      className="card flex flex-col p-4"
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'grid h-8 w-8 place-items-center rounded-lg',
            tone === 'danger' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'bg-brand-500/10 text-brand-600 dark:text-brand-400',
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
        <span className="muted text-sm font-medium">{label}</span>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-2xl font-bold tabular-nums">{value}</span>
        {sub && <span className="muted text-xs">{sub}</span>}
      </div>
      {pct !== undefined && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5" role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
          <motion.div className="h-full rounded-full bg-brand-500" initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
        </div>
      )}
      {action && <div className="mt-auto pt-3">{action}</div>}
    </motion.div>
  )
}

/** Today / this week / overdue / streak progress for the task list. */
export function ProgressSummary({ tasks, weekStartsOn = 1, onRescheduleOverdue }) {
  const s = useMemo(() => {
    const today = todayKey()
    const start = startOfWeek(new Date(), weekStartsOn)
    const from = toKey(start)
    const to = toKey(addDays(start, 6))
    const todays = tasks.filter((t) => t.dueDate === today)
    const week = tasks.filter((t) => t.dueDate >= from && t.dueDate <= to)
    const overdue = tasks.filter((t) => isOverdueNow(t))
    const completionDays = tasks.filter((t) => t.completedAt).map((t) => t.completedAt.slice(0, 10))
    return {
      todayDone: todays.filter((t) => t.completed).length,
      todayTotal: todays.length,
      weekDone: week.filter((t) => t.completed).length,
      weekTotal: week.length,
      overdue,
      streak: streak(completionDays),
    }
  }, [tasks, weekStartsOn])

  const ratio = (a, b) => (b ? a / b : 0)

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile icon={Sun} label="Today" value={`${s.todayDone}/${s.todayTotal}`} sub={s.todayTotal ? `${Math.round(ratio(s.todayDone, s.todayTotal) * 100)}%` : 'nothing due'} pct={ratio(s.todayDone, s.todayTotal)} delay={0} />
      <Tile icon={CalendarRange} label="This week" value={`${s.weekDone}/${s.weekTotal}`} sub={s.weekTotal ? `${Math.round(ratio(s.weekDone, s.weekTotal) * 100)}%` : ''} pct={ratio(s.weekDone, s.weekTotal)} delay={0.05} />
      <Tile
        icon={AlertTriangle}
        label="Overdue"
        value={s.overdue.length}
        sub={s.overdue.length ? 'need attention' : 'all clear'}
        tone={s.overdue.length ? 'danger' : 'brand'}
        delay={0.1}
        action={
          s.overdue.length > 0 &&
          onRescheduleOverdue && (
            <button onClick={() => onRescheduleOverdue(s.overdue)} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
              Move all to today →
            </button>
          )
        }
      />
      <Tile icon={Flame} label="Streak" value={`${s.streak}d`} sub="days with a completion" delay={0.15} />
    </div>
  )
}
