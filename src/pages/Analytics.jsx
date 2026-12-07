import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, CheckCircle2, Lightbulb, Smile, Target } from 'lucide-react'
import { PageHeader, Card, CardHeader, Segmented, StatCard } from '@/components/ui'
import { AreaChart, BarChart, DonutChart } from '@/components/charts'
import { useAppData } from '@/context/AppDataContext'
import { CATEGORIES, moodOf } from '@/constants'
import { addDays, formatLong, formatShort, formatWeekday, fromKey, lastNDays, startOfWeek } from '@/utils/date'
import { average, completedOn, wordCount } from '@/utils/stats'

/** Percent change, or null when the baseline is too small to be meaningful. */
const pctChange = (cur, prev, minBase = 3) => (prev >= minBase ? Math.round(((cur - prev) / prev) * 100) : null)

export default function Analytics() {
  const { tasks, journal, moods, profile } = useAppData()
  const [range, setRange] = useState(30)
  const weekStartsOn = profile.weekStartsOn ?? 1

  const a = useMemo(() => {
    const days = lastNDays(range)
    const prevDays = lastNDays(range * 2).slice(0, range)
    const inRange = new Set(days)
    const inPrev = new Set(prevDays)

    const due = tasks.filter((t) => inRange.has(t.dueDate))
    const done = tasks.filter((t) => t.completed && inRange.has(t.completedAt?.slice(0, 10)))
    const prevDone = tasks.filter((t) => t.completed && inPrev.has(t.completedAt?.slice(0, 10)))
    const rate = due.length ? Math.round((due.filter((t) => t.completed).length / due.length) * 100) : 0

    const moodVals = days.map((k) => moods[k]?.value).filter(Boolean)
    const prevMood = prevDays.map((k) => moods[k]?.value).filter(Boolean)
    const entries = journal.filter((e) => inRange.has(e.date))
    const words = entries.reduce((s, e) => s + wordCount(e.content), 0)

    // Daily series
    const series = days.map((k) => ({
      label: range > 7 ? formatShort(fromKey(k)) : formatWeekday(fromKey(k)),
      title: formatLong(fromKey(k)),
      value: completedOn(tasks, k),
    }))

    // By weekday (ordered by the user's week start)
    const wd = Array.from({ length: 7 }, () => 0)
    done.forEach((t) => wd[fromKey(t.completedAt.slice(0, 10)).getDay()]++)
    const weekStart = startOfWeek(new Date(), weekStartsOn)
    const weekdays = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(weekStart, i)
      return { label: formatWeekday(d), title: formatWeekday(d, 'long'), value: wd[d.getDay()] }
    })

    // By category
    const categories = CATEGORIES.map((c) => ({ label: c, value: done.filter((t) => t.category === c).length })).sort((x, y) => y.value - x.value)

    // Priority mix of completed tasks — categorical slots 1–3 in fixed order.
    const priorities = [
      { label: 'High', value: done.filter((t) => t.priority === 'high').length, color: 'var(--series-1)' },
      { label: 'Medium', value: done.filter((t) => t.priority === 'medium').length, color: 'var(--series-2)' },
      { label: 'Low', value: done.filter((t) => t.priority === 'low').length, color: 'var(--series-3)' },
    ]

    // Mood vs productivity: compare average completions on good vs low days.
    const good = days.filter((k) => moods[k]?.value >= 4).map((k) => completedOn(tasks, k))
    const low = days.filter((k) => moods[k] && moods[k].value <= 2).map((k) => completedOn(tasks, k))
    const bestWeekday = [...weekdays].sort((x, y) => y.value - x.value)[0]

    return {
      done: done.length,
      doneTrend: pctChange(done.length, prevDone.length),
      rate,
      avgMood: average(moodVals),
      moodTrend: prevMood.length >= 3 ? pctChange(average(moodVals), average(prevMood), 1) : null,
      entries: entries.length,
      words,
      series,
      weekdays,
      categories,
      priorities,
      goodAvg: average(good),
      lowAvg: average(low),
      hasMoodCompare: good.length > 0 && low.length > 0,
      bestWeekday,
      topCategory: categories[0],
    }
  }, [tasks, journal, moods, range, weekStartsOn])

  const maxCat = Math.max(1, ...a.categories.map((c) => c.value))
  const mood = moodOf(a.avgMood)

  const insights = [
    a.bestWeekday?.value > 0 && `${a.bestWeekday.title} is your most productive day, with ${a.bestWeekday.value} tasks completed.`,
    a.topCategory?.value > 0 && `Most of your finished work is in ${a.topCategory.label} (${a.topCategory.value} tasks).`,
    a.hasMoodCompare &&
      `On good-mood days you complete ${a.goodAvg.toFixed(1)} tasks on average, versus ${a.lowAvg.toFixed(1)} on low days.`,
    a.entries > 0 && `You wrote ${a.entries} journal entr${a.entries === 1 ? 'y' : 'ies'} — about ${Math.round(a.words / a.entries)} words each.`,
  ].filter(Boolean)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Understand how you work and how you feel."
        actions={
          <Segmented
            value={range}
            onChange={setRange}
            options={[
              { value: 7, label: '7 days' },
              { value: 30, label: '30 days' },
              { value: 90, label: '90 days' },
            ]}
          />
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CheckCircle2} label="Tasks completed" value={a.done} trend={a.doneTrend} caption="vs previous period" />
        <StatCard icon={Target} label="Completion rate" value={`${a.rate}%`} caption="of tasks due in range" delay={0.05} />
        <StatCard
          icon={Smile}
          label="Average mood"
          value={mood ? `${mood.emoji} ${a.avgMood.toFixed(1)}` : '—'}
          trend={a.moodTrend}
          caption="vs previous period"
          delay={0.1}
        />
        <StatCard icon={BookOpen} label="Journal entries" value={a.entries} caption={`${a.words.toLocaleString()} words written`} delay={0.15} />
      </div>

      <Card delay={0.1}>
        <CardHeader title="Tasks completed per day" subtitle={`Last ${range} days`} />
        <div className="p-5">
          <AreaChart data={a.series} height={260} valueLabel="Completed" />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Card delay={0.15}>
          <CardHeader title="By weekday" subtitle="Completed tasks" />
          <div className="p-5 pt-6">
            <BarChart data={a.weekdays} height={200} valueLabel="Completed" labelEvery={1} />
          </div>
        </Card>

        <Card delay={0.2}>
          <CardHeader title="By category" subtitle="Completed tasks" />
          <ul className="space-y-4 p-5">
            {a.categories.map((c, i) => (
              <li key={c.label}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium">{c.label}</span>
                  <span className="muted tabular-nums">{c.value}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(c.value / maxCat) * 100}%` }}
                    transition={{ duration: 0.8, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full bg-brand-500"
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card delay={0.25} className="lg:col-span-2 xl:col-span-1">
          <CardHeader title="Priority mix" subtitle="Completed tasks by priority" />
          <div className="p-5">
            <DonutChart segments={a.priorities} centerLabel="completed" size={150} />
          </div>
        </Card>
      </div>

      <Card delay={0.3} className="relative overflow-hidden">
        <div className="absolute -left-16 -top-16 h-48 w-48 rounded-full bg-brand-500/10 blur-3xl" />
        <CardHeader icon={Lightbulb} title="Insights" subtitle="Patterns from your data" />
        <ul className="relative grid gap-3 p-5 md:grid-cols-2">
          {insights.length ? (
            insights.map((text, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 + i * 0.06 }}
                className="flex gap-3 rounded-xl border border-slate-200/70 p-4 text-sm dark:border-white/[.06]"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                {text}
              </motion.li>
            ))
          ) : (
            <li className="muted text-sm">Complete a few tasks and log your mood to unlock insights.</li>
          )}
        </ul>
      </Card>
    </div>
  )
}
