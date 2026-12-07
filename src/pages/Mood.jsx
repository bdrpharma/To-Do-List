import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Activity, CalendarCheck, Heart, Smile, Sparkles } from 'lucide-react'
import { PageHeader, Card, CardHeader, Button, Textarea, StatCard, EmptyState } from '@/components/ui'
import { AreaChart, DonutChart, MoodHeatmap } from '@/components/charts'
import { MoodPicker } from '@/components/MoodPicker'
import { useAppData } from '@/context/AppDataContext'
import { useToast } from '@/context/ToastContext'
import { MOODS, moodOf } from '@/constants'
import { formatLong, formatShort, formatWeekday, fromKey, lastNDays, todayKey } from '@/utils/date'
import { average, streak } from '@/utils/stats'

export default function Mood() {
  const { moods, setMood, profile } = useAppData()
  const { toast } = useToast()
  const today = todayKey()
  const [value, setValue] = useState(moods[today]?.value ?? null)
  const [note, setNote] = useState(moods[today]?.note ?? '')

  useEffect(() => {
    setValue(moods[today]?.value ?? null)
    setNote(moods[today]?.note ?? '')
    // Only resync when today's saved record changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moods[today]?.value, moods[today]?.note])

  const save = () => {
    if (!value) return
    setMood(today, value, note.trim())
    toast('Mood saved for today')
  }

  const data = useMemo(() => {
    const d30 = lastNDays(30)
    const d90 = lastNDays(90)
    const vals30 = d30.map((k) => moods[k]?.value).filter(Boolean)
    const vals90 = d90.map((k) => moods[k]?.value).filter(Boolean)

    // Best weekday by average mood over 90 days.
    const byWeekday = Array.from({ length: 7 }, () => [])
    d90.forEach((k) => moods[k] && byWeekday[fromKey(k).getDay()].push(moods[k].value))
    const best = byWeekday
      .map((v, i) => ({ i, avg: average(v), n: v.length }))
      .filter((x) => x.n)
      .sort((a, b) => b.avg - a.avg)[0]

    return {
      avg30: average(vals30),
      checkins30: vals30.length,
      streak: streak(Object.keys(moods)),
      bestDay: best ? formatWeekday(new Date(2024, 0, 7 + best.i), 'long') : null,
      trend: d30.map((k) => ({
        label: formatShort(fromKey(k)),
        title: formatLong(fromKey(k)),
        value: moods[k]?.value ?? null,
      })),
      distribution: MOODS.slice()
        .reverse()
        .map((m) => ({ label: `${m.emoji} ${m.label}`, value: vals90.filter((v) => v === m.value).length, color: m.color })),
      recent: Object.entries(moods)
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, 6),
    }
  }, [moods])

  const avgMood = moodOf(data.avg30)

  return (
    <div className="space-y-6">
      <PageHeader title="Mood Tracker" description="Notice your patterns, one day at a time." />

      <Card className="relative overflow-hidden p-6">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-500/15 blur-3xl" />
          <div className="relative">
            <p className="text-sm font-medium text-brand-600 dark:text-brand-400">{formatLong(new Date())}</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight">How are you feeling today, {profile.name}?</h2>
            <div className="mt-6 max-w-3xl">
              <MoodPicker value={value} onChange={setValue} size="lg" />
            </div>
            <motion.div initial={false} animate={{ height: value ? 'auto' : 0, opacity: value ? 1 : 0 }} className="overflow-hidden">
              <div className="mt-5 flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-end">
                <Textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What's behind this feeling? (optional)"
                  className="flex-1"
                />
                <Button onClick={save} icon={Heart} className="sm:mb-0.5">
                  {moods[today] ? 'Update' : 'Save check-in'}
                </Button>
              </div>
            </motion.div>
          </div>
        </Card>

      <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            icon={Smile}
            label="30-day average"
            value={avgMood ? `${avgMood.emoji} ${data.avg30.toFixed(1)}` : '—'}
            caption={avgMood?.label ?? 'no data yet'}
          />
          <StatCard icon={CalendarCheck} label="Check-in streak" value={`${data.streak}d`} caption={`${data.checkins30} of last 30 days`} delay={0.05} />
          <StatCard icon={Sparkles} label="Best day" value={data.bestDay ?? '—'} caption="highest average mood" delay={0.1} />
      </div>

      <Card delay={0.1}>
        <CardHeader icon={Activity} title="Mood calendar" subtitle="Last 26 weeks · hover a day for details" />
        <div className="p-5">
          <MoodHeatmap moods={moods} weeks={26} weekStartsOn={profile.weekStartsOn ?? 1} />
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2" delay={0.15}>
          <CardHeader title="Mood trend" subtitle="Daily score, last 30 days (1 = rough, 5 = great)" />
          <div className="p-5">
            <AreaChart
              data={data.trend}
              yMin={1}
              yMax={5}
              yTicks={[1, 2, 3, 4, 5]}
              height={240}
              valueLabel="Mood"
              formatValue={(v) => `${moodOf(v).emoji} ${moodOf(v).label}`}
            />
          </div>
        </Card>
        <Card delay={0.2}>
          <CardHeader title="Distribution" subtitle="Last 90 days" />
          <div className="p-5">
            {data.distribution.some((d) => d.value) ? (
              <DonutChart segments={data.distribution} centerLabel="check-ins" size={150} stacked />
            ) : (
              <EmptyState title="No check-ins yet" />
            )}
          </div>
        </Card>
      </div>

      <Card delay={0.25}>
        <CardHeader title="Recent check-ins" />
        <ul className="divide-y divide-slate-100 p-2 dark:divide-white/5">
          {data.recent.map(([key, m]) => {
            const mood = moodOf(m.value)
            return (
              <li key={key} className="flex items-center gap-4 px-3 py-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xl" style={{ background: `color-mix(in srgb, ${mood.color} 18%, transparent)` }}>
                  {mood.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{mood.label}</p>
                  <p className="muted truncate text-xs">{m.note || 'No note'}</p>
                </div>
                <span className="muted shrink-0 text-xs">{formatShort(fromKey(key))}</span>
              </li>
            )
          })}
        </ul>
      </Card>
    </div>
  )
}
