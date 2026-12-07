import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, ChevronLeft, ChevronRight, Plus, CalendarDays, Download, Repeat } from 'lucide-react'
import { PageHeader, Button, Card, EmptyState } from '@/components/ui'
import { TaskItem } from '@/components/tasks/TaskItem'
import { TaskFormModal } from '@/components/tasks/TaskFormModal'
import { MoodPicker } from '@/components/MoodPicker'
import { useAppData } from '@/context/AppDataContext'
import { useToast } from '@/context/ToastContext'
import { useTaskActions } from '@/hooks/useTaskActions'
import { RECURRENCES, isOverdueNow, projectOccurrences, sortTasks, tasksToICS } from '@/utils/tasks'
import { moodOf, PRIORITIES } from '@/constants'
import { addDays, addMonths, formatLong, formatMonth, formatWeekday, fromKey, monthGrid, startOfWeek, toKey, todayKey } from '@/utils/date'
import { cn } from '@/utils/cn'
import { saveTextFile } from '@/native/files'

export default function CalendarPage() {
  const { tasks, journal, moods, setMood, clearMood, profile } = useAppData()
  const { toast } = useToast()
  const actions = useTaskActions()
  const [dragOver, setDragOver] = useState(null)
  const weekStartsOn = profile.weekStartsOn ?? 1
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selected, setSelected] = useState(todayKey())
  const [direction, setDirection] = useState(0)
  const [modal, setModal] = useState({ open: false, task: null })

  const days = monthGrid(month, weekStartsOn)
  const rangeFrom = toKey(days[0])
  const rangeTo = toKey(days[days.length - 1])

  const byDay = useMemo(() => {
    const map = {}
    sortTasks(tasks.filter((t) => t.dueDate)).forEach((t) => (map[t.dueDate] ??= []).push(t))
    return map
  }, [tasks])

  // Future occurrences of open recurring tasks, shown as faint "projected" chips.
  const projected = useMemo(() => {
    const map = {}
    tasks.forEach((t) => projectOccurrences(t, rangeFrom, rangeTo).forEach((key) => (map[key] ??= []).push(t)))
    return map
  }, [tasks, rangeFrom, rangeTo])
  const journalByDay = useMemo(() => Object.fromEntries(journal.map((e) => [e.date, e])), [journal])

  const weekdayNames = Array.from({ length: 7 }, (_, i) => formatWeekday(addDays(startOfWeek(new Date(), weekStartsOn), i)))

  const go = (n) => {
    setDirection(n)
    setMonth((m) => addMonths(m, n))
  }
  const goToday = () => {
    const now = new Date()
    setDirection(0)
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1))
    setSelected(todayKey())
  }

  const dayTasks = byDay[selected] ?? []
  const dayProjected = projected[selected] ?? []

  const onDrop = (e, key) => {
    e.preventDefault()
    setDragOver(null)
    const task = tasks.find((t) => t.id === e.dataTransfer.getData('text/dayflow-task'))
    if (task && task.dueDate !== key) actions.reschedule(task, key)
  }

  const exportIcs = async () => {
    const exportable = tasks.filter((t) => !t.completed && t.dueDate)
    if (!exportable.length) return toast('No open tasks with a deadline to export', 'error')
    try {
      if ((await saveTextFile(`dayflow-tasks-${todayKey()}.ics`, tasksToICS(exportable), 'text/calendar')) === 'cancelled') return
    } catch {
      return toast('Could not export the calendar file', 'error')
    }
    toast(`Exported ${exportable.length} tasks`, 'success', { description: 'Recurring tasks keep their repeat rules.' })
  }
  const entry = journalByDay[selected]
  const selDate = fromKey(selected)

  return (
    <div>
      <PageHeader
        title="Calendar"
        description="Drag tasks between days to reschedule. Recurring tasks show their upcoming repeats."
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={exportIcs} title="Export open tasks as an .ics calendar file">
              <span className="hidden sm:inline">Export .ics</span>
            </Button>
            <Button icon={Plus} onClick={() => setModal({ open: true, task: null })}>
              Add to {selected === todayKey() ? 'today' : 'this day'}
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card className="p-4 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight">{formatMonth(month)}</h2>
            <div className="flex items-center gap-1">
              <Button variant="secondary" size="sm" onClick={goToday}>
                Today
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => go(-1)} aria-label="Previous month">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => go(1)} aria-label="Next month">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {weekdayNames.map((d) => (
              <div key={d} className="pb-2 text-center text-xs font-medium text-slate-400">
                {d}
              </div>
            ))}
          </div>

          <div className="overflow-hidden">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={month.toISOString()}
                custom={direction}
                initial={{ opacity: 0, x: direction * 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -30 }}
                transition={{ duration: 0.22 }}
                className="grid grid-cols-7 gap-1 sm:gap-2"
              >
                {days.map((d) => {
                  const key = toKey(d)
                  const inMonth = d.getMonth() === month.getMonth()
                  const isToday = key === todayKey()
                  const isSelected = key === selected
                  const list = byDay[key] ?? []
                  // Daily/weekday repeats would fill every cell; they're listed in the day panel instead.
                  const ghosts = (projected[key] ?? []).filter((t) => t.recurrence !== 'daily' && t.recurrence !== 'weekdays')
                  const open = list.filter((t) => !t.completed)
                  const shown = list.slice(0, 3)
                  const ghostShown = ghosts.slice(0, Math.max(0, 3 - shown.length))
                  const hidden = list.length + ghosts.length - shown.length - ghostShown.length
                  const mood = moods[key] && moodOf(moods[key].value)
                  return (
                    <div
                      key={key}
                      role="button"
                      tabIndex={0}
                      aria-label={`${formatLong(d)}${list.length ? `, ${open.length} open tasks` : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => setSelected(key)}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSelected(key))}
                      onDragOver={(e) => {
                        e.preventDefault()
                        e.dataTransfer.dropEffect = 'move'
                        if (dragOver !== key) setDragOver(key)
                      }}
                      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDragOver(null)}
                      onDrop={(e) => onDrop(e, key)}
                      className={cn(
                        'group relative flex aspect-square cursor-pointer flex-col rounded-xl border p-1.5 text-left transition sm:aspect-auto sm:min-h-[104px] sm:p-2',
                        dragOver === key
                          ? 'border-brand-500 bg-brand-500/10 ring-2 ring-brand-500/30'
                          : isSelected
                          ? 'border-brand-500 bg-brand-500/[.06] ring-2 ring-brand-500/20'
                          : 'border-slate-200/70 hover:border-slate-300 hover:bg-slate-50 dark:border-white/[.06] dark:hover:border-white/15 dark:hover:bg-white/[.02]',
                        !inMonth && 'opacity-40',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            'grid h-6 w-6 place-items-center rounded-full text-xs font-semibold tabular-nums',
                            isToday && 'bg-brand-500 text-white',
                          )}
                        >
                          {d.getDate()}
                        </span>
                        {mood && (
                          <span className="hidden text-sm leading-none sm:inline" title={mood.label}>
                            {mood.emoji}
                          </span>
                        )}
                      </div>
                      {/* Desktop: show task titles */}
                      <div className="mt-1 hidden flex-1 space-y-1 sm:block">
                        {shown.map((t) => (
                          <div
                            key={t.id}
                            draggable={!t.completed}
                            onDragStart={(e) => {
                              e.dataTransfer.setData('text/dayflow-task', t.id)
                              e.dataTransfer.effectAllowed = 'move'
                            }}
                            onDragEnd={() => setDragOver(null)}
                            title={t.completed ? t.title : `${t.title} — drag to reschedule`}
                            className={cn(
                              'flex items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium',
                              t.completed
                                ? 'text-slate-400 line-through'
                                : isOverdueNow(t)
                                  ? 'cursor-grab bg-rose-500/10 text-rose-700 active:cursor-grabbing dark:text-rose-300'
                                  : 'cursor-grab bg-slate-100 text-slate-700 active:cursor-grabbing dark:bg-white/5 dark:text-slate-300',
                            )}
                          >
                            <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', PRIORITIES[t.priority].dot)} />
                            {t.dueTime && <span className="hidden shrink-0 tabular-nums opacity-70 2xl:inline">{t.dueTime}</span>}
                            <span className="truncate">{t.title}</span>
                            {t.recurrence && <Repeat className="hidden h-2.5 w-2.5 shrink-0 opacity-60 xl:block" />}
                          </div>
                        ))}
                        {ghostShown.map((t) => (
                          <div
                            key={`ghost-${t.id}`}
                            title={`${t.title} — repeats ${RECURRENCES[t.recurrence].short.toLowerCase()} (projected)`}
                            className="flex items-center gap-1 truncate rounded-md border border-dashed border-slate-300 px-1.5 py-px text-[10px] text-slate-400 dark:border-white/10"
                          >
                            <Repeat className="h-2.5 w-2.5 shrink-0" />
                            <span className="truncate">{t.title}</span>
                          </div>
                        ))}
                        {hidden > 0 && <p className="px-1.5 text-[10px] text-slate-400">+{hidden} more</p>}
                      </div>
                      {/* Mobile: dots */}
                      <div className="mt-auto flex items-center gap-0.5 sm:hidden">
                        {open.slice(0, 3).map((t) => (
                          <span key={t.id} className={cn('h-1 w-1 rounded-full', PRIORITIES[t.priority].dot)} />
                        ))}
                      </div>
                      {journalByDay[key] && <BookOpen className="absolute bottom-1.5 right-1.5 hidden h-3 w-3 text-brand-500 sm:block" />}
                    </div>
                  )
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </Card>

        {/* Day details */}
        <div className="space-y-6">
          <Card className="p-5" key={selected}>
            <p className="text-xs font-medium uppercase tracking-wider text-brand-600 dark:text-brand-400">
              {selected === todayKey() ? 'Today' : 'Selected day'}
            </p>
            <h3 className="mt-1 text-lg font-semibold">{formatLong(selDate)}</h3>

            <div className="mt-5">
              <p className="label">Mood</p>
              <MoodPicker value={moods[selected]?.value ?? null} onChange={(v) => (v ? setMood(selected, v) : clearMood(selected))} />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between px-5 pt-5">
              <h3 className="font-semibold">Tasks · {dayTasks.length}</h3>
              <Button variant="soft" size="sm" icon={Plus} onClick={() => setModal({ open: true, task: null })}>
                Add
              </Button>
            </div>
            <div className="p-3">
              {dayTasks.length ? (
                <ul className="space-y-0.5">
                  <AnimatePresence initial={false}>
                    {dayTasks.map((t) => (
                      <TaskItem key={t.id} task={t} compact onEdit={(task) => setModal({ open: true, task })} />
                    ))}
                  </AnimatePresence>
                </ul>
              ) : (
                <EmptyState icon={CalendarDays} title="No tasks" description="This day is wide open." className="py-8" />
              )}
              {dayProjected.length > 0 && (
                <div className="mt-2 border-t border-slate-100 px-3 pt-3 dark:border-white/5">
                  <p className="muted mb-1.5 text-xs font-medium">Repeats scheduled for this day</p>
                  <ul className="space-y-1">
                    {dayProjected.map((t) => (
                      <li key={t.id}>
                        <button
                          onClick={() => setModal({ open: true, task: t })}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-white/[.03]"
                        >
                          <Repeat className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{t.title}</span>
                          <span className="ml-auto shrink-0 text-[11px]">{RECURRENCES[t.recurrence].short}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="muted mt-1.5 px-2 text-[11px]">Each repeat is created when you complete the current one.</p>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Journal</h3>
              <Link to={entry ? `/journal?entry=${entry.id}` : `/journal?date=${selected}`} className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400">
                {entry ? 'Open entry' : 'Write entry'}
              </Link>
            </div>
            {entry ? (
              <div className="mt-3">
                <p className="font-medium">{entry.title}</p>
                <p className="muted mt-1 line-clamp-3 text-sm">{entry.content}</p>
              </div>
            ) : (
              <p className="muted mt-3 text-sm">No entry for this day.</p>
            )}
          </Card>
        </div>
      </div>

      <TaskFormModal
        open={modal.open}
        task={modal.task}
        defaultDate={selected}
        onClose={() => setModal({ open: false, task: null })}
      />
    </div>
  )
}
