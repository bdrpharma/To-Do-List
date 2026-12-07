import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDownNarrowWide, ArrowUpNarrowWide, CalendarDays, CalendarPlus, CheckCheck, ClipboardList, Download, ListChecks, Plus, Repeat, Search, SquareCheck, Trash2, X,
} from 'lucide-react'
import { PageHeader, Button, Card, Segmented, Input, Select, EmptyState } from '@/components/ui'
import { TaskItem } from '@/components/tasks/TaskItem'
import { TaskFormModal } from '@/components/tasks/TaskFormModal'
import { ProgressSummary } from '@/components/tasks/ProgressSummary'
import { useAppData } from '@/context/AppDataContext'
import { useToast } from '@/context/ToastContext'
import { useTaskActions } from '@/hooks/useTaskActions'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { CATEGORIES, PRIORITIES } from '@/constants'
import { addDays, diffDays, toKey, todayKey } from '@/utils/date'
import { SORTS, collectTags, isOverdueNow, matchesQuery, sortTasks, tasksToICS } from '@/utils/tasks'
import { saveTextFile } from '@/native/files'
import { cn } from '@/utils/cn'

const TABS = {
  today: (t) => t.dueDate === todayKey(),
  upcoming: (t) => !t.completed && t.dueDate > todayKey(),
  overdue: (t) => isOverdueNow(t),
  someday: (t) => !t.completed && !t.dueDate,
  completed: (t) => t.completed,
  all: () => true,
}

const DEFAULT_VIEW = { tab: 'today', category: 'all', priority: 'all', tags: [], recurringOnly: false, sort: 'due', dir: 'asc', group: 'date' }

const DATE_GROUPS = ['Overdue', 'Today', 'Tomorrow', 'Next 7 days', 'Later', 'No date']
const dateGroup = (t) => {
  if (isOverdueNow(t)) return 'Overdue'
  if (!t.dueDate) return 'No date'
  const d = diffDays(todayKey(), t.dueDate)
  if (d <= 0) return 'Today'
  if (d === 1) return 'Tomorrow'
  if (d <= 7) return 'Next 7 days'
  return 'Later'
}

const GROUPERS = {
  none: null,
  date: { label: 'Deadline', key: dateGroup, order: DATE_GROUPS },
  priority: { label: 'Priority', key: (t) => PRIORITIES[t.priority].label, order: ['High', 'Medium', 'Low'] },
  category: { label: 'Category', key: (t) => t.category, order: CATEGORIES },
}

export default function Tasks() {
  const { tasks, profile } = useAppData()
  const { toast } = useToast()
  const actions = useTaskActions()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useLocalStorage('task-view', DEFAULT_VIEW, { parse: (v) => ({ ...DEFAULT_VIEW, ...v }) })
  const [modal, setModal] = useState({ open: false, task: null })
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [showAllTags, setShowAllTags] = useState(false)
  const query = params.get('q') ?? ''

  const patchView = (patch) => setView((v) => ({ ...v, ...patch }))
  const setQuery = (q) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (q) next.set('q', q)
        else next.delete('q')
        return next
      },
      { replace: true },
    )

  // Deep link from notifications / calendar: /tasks?task=<id> opens the editor.
  useEffect(() => {
    const id = params.get('task')
    if (!id) return
    const found = tasks.find((t) => t.id === id)
    if (found) setModal({ open: true, task: found })
    else toast('That task no longer exists', 'error')
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('task')
        return next
      },
      { replace: true },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  // When searching, look across everything rather than just the current tab.
  const activeTab = query ? 'all' : view.tab
  const allTags = useMemo(() => collectTags(tasks), [tasks])
  const counts = useMemo(() => Object.fromEntries(Object.entries(TABS).map(([k, fn]) => [k, tasks.filter(fn).length])), [tasks])

  const filtersActive = view.category !== 'all' || view.priority !== 'all' || view.tags.length > 0 || view.recurringOnly || !!query

  const visible = useMemo(() => {
    const list = tasks
      .filter(TABS[activeTab])
      .filter((t) => view.category === 'all' || t.category === view.category)
      .filter((t) => view.priority === 'all' || t.priority === view.priority)
      .filter((t) => view.tags.every((tag) => t.tags.includes(tag)))
      .filter((t) => !view.recurringOnly || !!t.recurrence)
      .filter((t) => matchesQuery(t, query))
    const sort = activeTab === 'completed' && view.sort === 'due' ? 'completed' : view.sort
    return sortTasks(list, sort, view.dir).slice(0, 300)
  }, [tasks, activeTab, view, query])

  const open = visible.filter((t) => !t.completed)
  const done = visible.filter((t) => t.completed)

  const groups = useMemo(() => {
    const g = GROUPERS[view.group]
    if (!g || activeTab === 'completed') return [{ name: null, items: open }]
    const map = new Map()
    open.forEach((t) => {
      const k = g.key(t)
      if (!map.has(k)) map.set(k, [])
      map.get(k).push(t)
    })
    return g.order.filter((k) => map.has(k)).map((name) => ({ name, items: map.get(name) }))
  }, [open, view.group, activeTab])

  // Drop selections that are no longer visible.
  useEffect(() => {
    setSelected((prev) => {
      const ids = new Set(visible.map((t) => t.id))
      const next = new Set([...prev].filter((id) => ids.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [visible])

  const toggleSelect = (task) =>
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(task.id) ? next.delete(task.id) : next.add(task.id)
      return next
    })
  const selectedTasks = visible.filter((t) => selected.has(t.id))
  const allSelected = visible.length > 0 && selected.size === visible.length
  const exitSelect = () => {
    setSelecting(false)
    setSelected(new Set())
  }

  const toggleTag = (tag) => patchView({ tags: view.tags.includes(tag) ? view.tags.filter((t) => t !== tag) : [...view.tags, tag] })
  const clearFilters = () => {
    patchView({ category: 'all', priority: 'all', tags: [], recurringOnly: false })
    setQuery('')
  }

  const exportIcs = async () => {
    const exportable = tasks.filter((t) => !t.completed && t.dueDate)
    if (!exportable.length) return toast('No open tasks with a deadline to export', 'error')
    try {
      if ((await saveTextFile(`dayflow-tasks-${todayKey()}.ics`, tasksToICS(exportable), 'text/calendar')) === 'cancelled') return
    } catch {
      return toast('Could not export the calendar file', 'error')
    }
    toast(`Exported ${exportable.length} tasks`, 'success', { description: 'Import the .ics file into Google, Apple or Outlook Calendar.' })
  }

  const editTask = (task) => setModal({ open: true, task })
  const renderItem = (t) => (
    <TaskItem key={t.id} task={t} onEdit={editTask} selectable={selecting} selected={selected.has(t.id)} onSelect={toggleSelect} onTagClick={(tag) => !view.tags.includes(tag) && toggleTag(tag)} />
  )

  const tagsShown = showAllTags ? allTags : allTags.slice(0, 10)

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Plan, prioritize and get things done."
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={exportIcs} title="Export open tasks to your calendar (.ics)">
              <span className="hidden sm:inline">Export .ics</span>
            </Button>
            <Button variant={selecting ? 'soft' : 'secondary'} icon={SquareCheck} onClick={() => (selecting ? exitSelect() : setSelecting(true))}>
              {selecting ? 'Done' : 'Select'}
            </Button>
            <Button icon={Plus} onClick={() => setModal({ open: true, task: null })}>
              New task
            </Button>
          </>
        }
      />

      <div className="mb-6">
        <ProgressSummary tasks={tasks} weekStartsOn={profile.weekStartsOn ?? 1} onRescheduleOverdue={(list) => actions.reschedule(list, todayKey())} />
      </div>

      <Card className="mb-6 space-y-3 p-3 sm:p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <Segmented
            value={activeTab}
            onChange={(v) => {
              patchView({ tab: v })
              setQuery('')
            }}
            options={[
              { value: 'today', label: 'Today', count: counts.today },
              { value: 'upcoming', label: 'Upcoming', count: counts.upcoming },
              { value: 'overdue', label: 'Overdue', count: counts.overdue },
              { value: 'someday', label: 'No date', count: counts.someday },
              { value: 'completed', label: 'Completed', count: counts.completed },
              { value: 'all', label: 'All', count: counts.all },
            ]}
          />
          <div className="xl:w-72">
            <Input icon={Search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tasks, notes, #tags…" className="h-10 py-2" aria-label="Search tasks" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <Select value={view.category} onChange={(e) => patchView({ category: e.target.value })} className="h-9 py-1.5 sm:w-40" aria-label="Filter by category">
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <Select value={view.priority} onChange={(e) => patchView({ priority: e.target.value })} className="h-9 py-1.5 sm:w-36" aria-label="Filter by priority">
            <option value="all">Any priority</option>
            {Object.entries(PRIORITIES).map(([k, p]) => (
              <option key={k} value={k}>
                {p.label}
              </option>
            ))}
          </Select>
          <Select value={view.group} onChange={(e) => patchView({ group: e.target.value })} className="h-9 py-1.5 sm:w-44" aria-label="Group tasks">
            <option value="none">No grouping</option>
            {Object.entries(GROUPERS)
              .filter(([, g]) => g)
              .map(([k, g]) => (
                <option key={k} value={k}>
                  Group: {g.label}
                </option>
              ))}
          </Select>
          <div className="flex gap-1">
            <Select value={view.sort} onChange={(e) => patchView({ sort: e.target.value })} className="h-9 py-1.5 sm:w-48" aria-label="Sort tasks">
              {Object.entries(SORTS)
                .filter(([k]) => k !== 'completed')
                .map(([k, s]) => (
                  <option key={k} value={k}>
                    Sort: {s.label}
                  </option>
                ))}
            </Select>
            <Button
              variant="secondary"
              size="icon"
              className="h-9 w-9"
              onClick={() => patchView({ dir: view.dir === 'asc' ? 'desc' : 'asc' })}
              aria-label={view.dir === 'asc' ? 'Sort descending' : 'Sort ascending'}
              title={view.dir === 'asc' ? 'Ascending' : 'Descending'}
            >
              {view.dir === 'asc' ? <ArrowUpNarrowWide className="h-4 w-4" /> : <ArrowDownNarrowWide className="h-4 w-4" />}
            </Button>
          </div>
          <button
            onClick={() => patchView({ recurringOnly: !view.recurringOnly })}
            aria-pressed={view.recurringOnly}
            className={cn(
              'col-span-2 flex h-9 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition sm:col-span-1',
              view.recurringOnly
                ? 'border-brand-500 bg-brand-500/10 text-brand-700 dark:text-brand-300'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5',
            )}
          >
            <Repeat className="h-3.5 w-3.5" /> Recurring
          </button>
          {filtersActive && (
            <button onClick={clearFilters} className="col-span-2 flex items-center justify-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white sm:ml-auto">
              <X className="h-3.5 w-3.5" /> Clear filters
            </button>
          )}
        </div>

        {allTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-white/5">
            <span className="muted mr-1 text-xs font-medium">Tags</span>
            {tagsShown.map(({ tag, count }) => {
              const on = view.tags.includes(tag)
              return (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  aria-pressed={on}
                  className={cn(
                    'rounded-lg px-2 py-0.5 text-xs font-medium transition',
                    on ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10',
                  )}
                >
                  #{tag} <span className={on ? 'text-white/70' : 'text-slate-400'}>{count}</span>
                </button>
              )
            })}
            {allTags.length > 10 && (
              <button onClick={() => setShowAllTags((s) => !s)} className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400">
                {showAllTags ? 'Show less' : `+${allTags.length - 10} more`}
              </button>
            )}
          </div>
        )}

        {query && (
          <p className="text-sm">
            <span className="muted">
              {visible.length} result{visible.length === 1 ? '' : 's'} for
            </span>{' '}
            <span className="rounded-lg bg-brand-500/10 px-2 py-0.5 font-medium text-brand-700 dark:text-brand-300">“{query}”</span>
          </p>
        )}
      </Card>

      {/* Bulk action bar */}
      <AnimatePresence>
        {selecting && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="sticky top-[72px] z-20 mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-brand-500/30 bg-white/95 p-2 pl-4 shadow-lift backdrop-blur dark:bg-ink-900/95"
          >
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => setSelected(allSelected ? new Set() : new Set(visible.map((t) => t.id)))}
                className="h-4 w-4 accent-[rgb(var(--brand-500))]"
              />
              {selected.size ? `${selected.size} selected` : 'Select all'}
            </label>
            <div className="ml-auto flex flex-wrap gap-1.5">
              <Button size="sm" variant="secondary" icon={CheckCheck} disabled={!selected.size} onClick={() => actions.completeMany(selectedTasks)}>
                Complete
              </Button>
              <Button size="sm" variant="secondary" icon={CalendarDays} disabled={!selected.size} onClick={() => actions.reschedule(selectedTasks, todayKey())}>
                Today
              </Button>
              <Button size="sm" variant="secondary" icon={CalendarPlus} disabled={!selected.size} onClick={() => actions.reschedule(selectedTasks, toKey(addDays(new Date(), 1)))}>
                Tomorrow
              </Button>
              <Button size="sm" variant="danger" icon={Trash2} disabled={!selected.size} onClick={() => actions.remove(selectedTasks)}>
                Delete
              </Button>
              <Button size="sm" variant="ghost" onClick={exitSelect} aria-label="Exit selection">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={filtersActive ? Search : activeTab === 'overdue' ? ListChecks : ClipboardList}
            title={filtersActive ? 'No matching tasks' : activeTab === 'overdue' ? 'Nothing overdue' : activeTab === 'completed' ? 'Nothing completed yet' : 'Nothing here'}
            description={filtersActive ? 'Try a different search or clear the filters.' : activeTab === 'overdue' ? 'You’re on top of everything. Nice.' : 'Add a task to get started.'}
            action={
              filtersActive ? (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button icon={Plus} onClick={() => setModal({ open: true, task: null })}>
                  New task
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {groups.map(
            (g) =>
              g.items.length > 0 && (
                <section key={g.name ?? 'open'}>
                  <h2 className={cn('mb-2 px-1 text-xs font-semibold uppercase tracking-wider', g.name === 'Overdue' ? 'text-rose-600 dark:text-rose-400' : 'muted')}>
                    {g.name ?? 'To do'} · {g.items.length}
                  </h2>
                  <ul className="space-y-2">
                    <AnimatePresence initial={false} mode="popLayout">
                      {g.items.map(renderItem)}
                    </AnimatePresence>
                  </ul>
                </section>
              ),
          )}
          {done.length > 0 && (
            <section>
              <h2 className="muted mb-2 px-1 text-xs font-semibold uppercase tracking-wider">Completed · {done.length}</h2>
              <ul className="space-y-2">
                <AnimatePresence initial={false} mode="popLayout">
                  {done.map(renderItem)}
                </AnimatePresence>
              </ul>
            </section>
          )}
          {visible.length === 300 && <p className="muted text-center text-xs">Showing the first 300 tasks. Narrow the filters to see more.</p>}
        </div>
      )}

      <TaskFormModal open={modal.open} task={modal.task} onClose={() => setModal({ open: false, task: null })} />
    </div>
  )
}
