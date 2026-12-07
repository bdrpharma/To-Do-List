import { forwardRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CalendarClock, ChevronDown, Copy, ListChecks, Pencil, Repeat, Trash2 } from 'lucide-react'
import { Badge, Checkbox } from '@/components/ui'
import { PRIORITIES } from '@/constants'
import { useAppData } from '@/context/AppDataContext'
import { useTaskActions } from '@/hooks/useTaskActions'
import { relativeDay } from '@/utils/date'
import { RECURRENCES, daysUntil, dueLabel, isOverdueNow, subtaskProgress } from '@/utils/tasks'
import { cn } from '@/utils/cn'

/**
 * A single task row.
 * - `compact`: borderless variant for dashboards/side panels.
 * - `selectable` + `selected` + `onSelect`: bulk-selection mode.
 * - `onTagClick`: makes tag chips act as filters.
 */
export const TaskItem = forwardRef(function TaskItem(
  { task, onEdit, compact = false, selectable = false, selected = false, onSelect, onTagClick },
  ref,
) {
  const { toggleSubtask } = useAppData()
  const actions = useTaskActions()
  const [expanded, setExpanded] = useState(false)

  const overdue = isOverdueNow(task)
  const dueSoon = !task.completed && !overdue && daysUntil(task) === 0 && !!task.dueTime
  const p = PRIORITIES[task.priority]
  const progress = subtaskProgress(task)

  return (
    <motion.li
      ref={ref}
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -24, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 500, damping: 40 }}
      className={cn(
        'group rounded-xl transition-colors',
        compact ? 'hover:bg-slate-50 dark:hover:bg-white/[.03]' : 'border bg-white dark:bg-ink-900',
        !compact && (selected ? 'border-brand-400 ring-2 ring-brand-500/15 dark:border-brand-500/60' : 'border-slate-200/70 dark:border-white/[.06]'),
      )}
    >
      <div className="flex items-start gap-3 px-3 py-3">
        {selectable && (
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onSelect?.(task)}
            className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-[rgb(var(--brand-500))]"
            aria-label={`Select ${task.title}`}
          />
        )}
        <Checkbox checked={task.completed} onChange={() => actions.toggle(task)} label={`${task.completed ? 'Reopen' : 'Complete'} ${task.title}`} className="mt-0.5" />

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => (onEdit ? onEdit(task) : setExpanded((e) => !e))}
            className={cn(
              'block max-w-full truncate text-left text-sm font-medium transition-colors hover:text-brand-600 dark:hover:text-brand-400',
              task.completed && 'text-slate-400 line-through decoration-slate-300 dark:text-slate-500 dark:decoration-slate-600',
            )}
          >
            {task.title}
          </button>
          {!compact && task.description && <p className="muted mt-0.5 line-clamp-1 text-xs">{task.description}</p>}

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Badge className={p.className} dot={p.dot}>
              {p.label}
            </Badge>
            {!compact && <Badge>{task.category}</Badge>}
            {task.dueDate && (
              <span
                className={cn(
                  'flex items-center gap-1 text-[11px]',
                  overdue ? 'font-medium text-rose-600 dark:text-rose-400' : dueSoon ? 'font-medium text-amber-600 dark:text-amber-400' : 'text-slate-400',
                )}
              >
                <CalendarClock className="h-3 w-3" />
                {overdue ? 'Overdue · ' : ''}
                {dueLabel(task, relativeDay)}
              </span>
            )}
            {task.recurrence && (
              <span className="flex items-center gap-1 text-[11px] text-slate-400" title={RECURRENCES[task.recurrence].label}>
                <Repeat className="h-3 w-3" />
                {RECURRENCES[task.recurrence].short}
              </span>
            )}
            {task.reminder !== null && !task.completed && (
              <span className="text-slate-400" title="Reminder set">
                <Bell className="h-3 w-3" />
              </span>
            )}
            {task.tags.map((tag) =>
              onTagClick ? (
                <button key={tag} type="button" onClick={() => onTagClick(tag)} className="text-[11px] font-medium text-brand-600 hover:underline dark:text-brand-400">
                  #{tag}
                </button>
              ) : (
                <span key={tag} className="text-[11px] font-medium text-brand-600 dark:text-brand-400">
                  #{tag}
                </span>
              ),
            )}
          </div>

          {progress.total > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="mt-2 flex w-full max-w-[260px] items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400"
              aria-expanded={expanded}
            >
              <ListChecks className="h-3.5 w-3.5 shrink-0" />
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
                <motion.span
                  className="block h-full rounded-full bg-brand-500"
                  initial={false}
                  animate={{ width: `${progress.pct * 100}%` }}
                  transition={{ duration: 0.4 }}
                />
              </span>
              <span className="tabular-nums">
                {progress.done}/{progress.total}
              </span>
              <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', expanded && 'rotate-180')} />
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          {onEdit && (
            <button onClick={() => onEdit(task)} className="muted rounded-lg p-1.5 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/5 dark:hover:text-white" aria-label="Edit task" title="Edit">
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          {!compact && (
            <button onClick={() => actions.duplicate(task)} className="muted hidden rounded-lg p-1.5 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/5 dark:hover:text-white sm:block" aria-label="Duplicate task" title="Duplicate">
              <Copy className="h-3.5 w-3.5" />
            </button>
          )}
          <button onClick={() => actions.remove(task)} className="muted rounded-lg p-1.5 hover:bg-rose-500/10 hover:text-rose-600" aria-label="Delete task" title="Delete">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && progress.total > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <ul className={cn('space-y-1 pb-3 pr-3', selectable ? 'pl-[68px]' : 'pl-11')}>
              {task.subtasks.map((s) => (
                <li key={s.id} className="flex items-center gap-2.5">
                  <Checkbox checked={s.done} onChange={() => toggleSubtask(task.id, s.id)} label={`Toggle ${s.title}`} className="h-4 w-4" />
                  <span className={cn('text-sm', s.done && 'text-slate-400 line-through')}>{s.title}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  )
})
