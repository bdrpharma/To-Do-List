import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { ArrowRight, BookOpen, CheckCircle2, Flame, ListChecks, Smile, TrendingUp, PenLine, CalendarClock } from 'lucide-react'
import { Card, CardHeader, StatCard, ProgressRing, EmptyState, Button } from '@/components/ui'
import { BarChart } from '@/components/charts'
import { TaskItem } from '@/components/tasks/TaskItem'
import { TaskFormModal } from '@/components/tasks/TaskFormModal'
import { MoodPicker } from '@/components/MoodPicker'
import { useAppData } from '@/context/AppDataContext'
import { useToast } from '@/context/ToastContext'
import { moodOf } from '@/constants'
import { fromKey, formatLong, formatShort, formatWeekday, greeting, lastNDays, relativeDay, todayKey } from '@/utils/date'
import { average, completedOn, isOverdue, streak } from '@/utils/stats'
import { isOverdueNow, sortTasks } from '@/utils/tasks'

export default function Dashboard() {
  const { tasks, journal, moods, setMood, profile } = useAppData()
  const { toast } = useToast()
  const [editing, setEditing] = useState(null)
  const today = todayKey()

  const stats = useMemo(() => {
    const todays = tasks.filter((t) => t.dueDate === today)
    const doneToday = todays.filter((t) => t.completed).length
    const week = lastNDays(7)
    const prevWeek = lastNDays(14).slice(0, 7)
    const weekDone = week.reduce((s, k) => s + completedOn(tasks, k), 0)
    const prevDone = prevWeek.reduce((s, k) => s + completedOn(tasks, k), 0)
    const moodVals = week.map((k) => moods[k]?.value).filter(Boolean)
    return {
      todays,
      doneToday,
      weekDone,
      weekTrend: prevDone ? Math.round(((weekDone - prevDone) / prevDone) * 100) : null,
      avgMood: average(moodVals),
      journalStreak: streak(journal.map((e) => e.date)),
      overdue: tasks.filter((t) => isOverdueNow(t)).length,
      weekly: week.map((k) => ({ label: formatWeekday(fromKey(k)), title: formatLong(fromKey(k)), value: completedOn(tasks, k) })),
    }
  }, [tasks, moods, journal, today])

  // Past-day overdue tasks first, then today's tasks in deadline order (completed last).
  const todayList = sortTasks([...tasks.filter(isOverdue), ...stats.todays])
  const upcoming = tasks
    .filter((t) => !t.completed && t.dueDate > today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4)
  const recent = [...journal].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
  const goal = profile.dailyGoal || 5
  const avgMood = moodOf(stats.avgMood)

  const pickMood = (v) => {
    if (v) {
      setMood(today, v)
      toast(`Mood logged: ${moodOf(v).label}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <Card className="relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-brand-300/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium text-brand-600 dark:text-brand-400">{formatLong(new Date())}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              {greeting()}, {profile.name} 👋
            </h1>
            <p className="muted mt-2 max-w-lg text-sm">
              {stats.todays.length - stats.doneToday > 0
                ? `You have ${stats.todays.length - stats.doneToday} task${stats.todays.length - stats.doneToday === 1 ? '' : 's'} left today${stats.overdue ? ` and ${stats.overdue} overdue` : ''}. One step at a time.`
                : 'Your day is clear. A perfect moment to reflect or plan ahead.'}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to="/tasks">
                <Button icon={ListChecks}>View tasks</Button>
              </Link>
              <Link to="/journal">
                <Button variant="secondary" icon={PenLine}>
                  Write journal
                </Button>
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-5">
            <ProgressRing value={stats.doneToday / goal} size={132} stroke={11}>
              <div>
                <p className="text-3xl font-bold tabular-nums">
                  {stats.doneToday}
                  <span className="muted text-base font-medium">/{goal}</span>
                </p>
                <p className="muted text-xs">daily goal</p>
              </div>
            </ProgressRing>
          </div>
        </div>
      </Card>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CheckCircle2} label="Done today" value={`${stats.doneToday}/${stats.todays.length}`} caption="tasks due today" delay={0.05} />
        <StatCard icon={TrendingUp} label="This week" value={stats.weekDone} trend={stats.weekTrend} caption="vs last week" delay={0.1} />
        <StatCard icon={Flame} label="Journal streak" value={`${stats.journalStreak}d`} caption={stats.journalStreak ? 'keep it going' : 'write today to start'} delay={0.15} />
        <StatCard
          icon={Smile}
          label="Avg. mood (7d)"
          value={avgMood ? `${avgMood.emoji} ${stats.avgMood.toFixed(1)}` : '—'}
          caption={avgMood ? avgMood.label : 'no check-ins yet'}
          delay={0.2}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Today */}
        <Card className="xl:col-span-2" delay={0.1}>
          <CardHeader
            icon={ListChecks}
            title="Today's focus"
            subtitle={`${stats.doneToday} of ${stats.todays.length} completed`}
            action={
              <Link to="/tasks" className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline dark:text-brand-400">
                All tasks <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="p-3 sm:p-4">
            {todayList.length ? (
              <ul className="space-y-0.5">
                <AnimatePresence initial={false}>
                  {todayList.slice(0, 7).map((t) => (
                    <TaskItem key={t.id} task={t} compact onEdit={setEditing} />
                  ))}
                </AnimatePresence>
              </ul>
            ) : (
              <EmptyState icon={CheckCircle2} title="Nothing due today" description="Add a task or enjoy the breathing room." />
            )}
          </div>
        </Card>

        {/* Mood check-in */}
        <Card delay={0.15}>
          <CardHeader icon={Smile} title="How are you feeling?" subtitle="Daily mood check-in" />
          <div className="p-5">
            <MoodPicker value={moods[today]?.value ?? null} onChange={pickMood} />
            <p className="muted mt-4 text-center text-xs">
              {moods[today] ? (
                <>
                  Logged as <span className="font-medium text-slate-700 dark:text-slate-200">{moodOf(moods[today].value).label}</span> ·{' '}
                  <Link to="/mood" className="text-brand-600 hover:underline dark:text-brand-400">
                    see trends
                  </Link>
                </>
              ) : (
                'Tap an emoji to log today’s mood.'
              )}
            </p>
            <div className="mt-6 border-t border-slate-100 pt-5 dark:border-white/5">
              <p className="label">Your week</p>
              <div className="grid grid-cols-7 gap-1.5">
                {lastNDays(7).map((k) => {
                  const m = moods[k] && moodOf(moods[k].value)
                  return (
                    <div key={k} className="flex flex-col items-center gap-1.5" title={m ? `${formatShort(fromKey(k))}: ${m.label}` : 'No check-in'}>
                      <span
                        className="grid aspect-square w-full place-items-center rounded-xl text-lg"
                        style={{ background: m ? `color-mix(in srgb, ${m.color} 22%, transparent)` : 'var(--mood-empty)' }}
                      >
                        {m ? m.emoji : <span className="text-xs text-slate-400">–</span>}
                      </span>
                      <span className={`text-[10px] ${k === today ? 'font-semibold text-brand-600 dark:text-brand-400' : 'text-slate-400'}`}>
                        {formatWeekday(fromKey(k), 'narrow')}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </Card>

        {/* Weekly chart */}
        <Card className="xl:col-span-2" delay={0.2}>
          <CardHeader icon={TrendingUp} title="Tasks completed" subtitle="Last 7 days" />
          <div className="p-5 pt-6">
            <BarChart data={stats.weekly} height={210} valueLabel="Completed" highlightLast />
          </div>
        </Card>

        {/* Upcoming */}
        <Card delay={0.25}>
          <CardHeader icon={CalendarClock} title="Coming up" subtitle="Next on your list" />
          <div className="p-3">
            {upcoming.length ? (
              <ul>
                {upcoming.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-white/[.03]">
                    <span className="truncate text-sm font-medium">{t.title}</span>
                    <span className="muted shrink-0 text-xs">{relativeDay(t.dueDate)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="All caught up" description="No upcoming tasks." className="py-8" />
            )}
          </div>
        </Card>
      </div>

      {/* Journal */}
      <Card delay={0.3}>
        <CardHeader
          icon={BookOpen}
          title="Recent journal"
          subtitle="Your latest reflections"
          action={
            <Link to="/journal" className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline dark:text-brand-400">
              Open journal <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <div className="grid gap-3 p-5 md:grid-cols-3">
          {recent.length ? (
            recent.map((e) => (
              <Link
                key={e.id}
                to={`/journal?entry=${e.id}`}
                className="group rounded-xl border border-slate-200/70 p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft dark:border-white/[.06] dark:hover:border-brand-500/40"
              >
                <div className="flex items-center justify-between">
                  <span className="muted text-xs">{formatShort(fromKey(e.date))}</span>
                  {e.mood && <span title={moodOf(e.mood).label}>{moodOf(e.mood).emoji}</span>}
                </div>
                <p className="mt-2 font-semibold group-hover:text-brand-600 dark:group-hover:text-brand-400">{e.title}</p>
                <p className="muted mt-1 line-clamp-2 text-sm">{e.content}</p>
              </Link>
            ))
          ) : (
            <EmptyState icon={BookOpen} title="No entries yet" description="Your first reflection is one click away." className="md:col-span-3" />
          )}
        </div>
      </Card>

      <TaskFormModal open={!!editing} task={editing} onClose={() => setEditing(null)} />
    </div>
  )
}
