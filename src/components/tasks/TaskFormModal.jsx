import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, Plus, Repeat, Trash2, X } from 'lucide-react'
import { Modal, Button, Field, Input, Textarea, Select, Checkbox } from '@/components/ui'
import { CATEGORIES, PRIORITIES } from '@/constants'
import { useAppData } from '@/context/AppDataContext'
import { useToast } from '@/context/ToastContext'
import { addDays, startOfWeek, toKey, todayKey } from '@/utils/date'
import { RECURRENCES, REMINDERS, collectTags } from '@/utils/tasks'
import { uid } from '@/utils/id'
import { cn } from '@/utils/cn'
import { TagInput } from './TagInput'

const blank = (dueDate, defaultReminder) => ({
  title: '',
  description: '',
  category: 'Work',
  priority: 'medium',
  dueDate: dueDate ?? todayKey(),
  dueTime: '',
  tags: [],
  subtasks: [],
  recurrence: null,
  reminder: defaultReminder ?? null,
})

const QUICK_DATES = () => {
  const today = new Date()
  return [
    { label: 'Today', value: todayKey() },
    { label: 'Tomorrow', value: toKey(addDays(today, 1)) },
    { label: 'Next week', value: toKey(addDays(startOfWeek(today, 1), 7)) },
    { label: 'No date', value: '' },
  ]
}

/** Create or edit a task. Pass `task` to edit; `defaultDate` to prefill a new task's due date. */
export function TaskFormModal({ open, onClose, task, defaultDate }) {
  const { tasks, addTask, updateTask, profile } = useAppData()
  const { toast } = useToast()
  const [form, setForm] = useState(() => blank(defaultDate, profile.defaultReminder))
  const [subText, setSubText] = useState('')
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(task ? { ...blank(), ...task, subtasks: task.subtasks.map((s) => ({ ...s })) } : blank(defaultDate, profile.defaultReminder))
    setSubText('')
    setTouched(false)
  }, [open, task, defaultDate, profile.defaultReminder])

  const tagSuggestions = useMemo(() => collectTags(tasks).map((t) => t.tag), [tasks])
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const errors = {
    title: !form.title.trim() ? 'Give your task a title.' : form.title.length > 140 ? 'Keep the title under 140 characters.' : null,
    time: form.dueTime && !form.dueDate ? 'Pick a date for this time.' : null,
  }
  const valid = !errors.title && !errors.time

  const addSubtask = () => {
    const title = subText.trim()
    if (!title) return
    set({ subtasks: [...form.subtasks, { id: uid(), title, done: false }] })
    setSubText('')
  }

  const submit = (e) => {
    e?.preventDefault()
    setTouched(true)
    if (!valid) return
    const pending = subText.trim() ? [...form.subtasks, { id: uid(), title: subText.trim(), done: false }] : form.subtasks
    const data = { ...form, subtasks: pending }
    if (task) {
      updateTask(task.id, data)
      toast('Task updated', 'success', { description: data.title.trim() })
    } else {
      addTask(data)
      toast('Task added', 'success', { description: data.title.trim() })
    }
    onClose()
  }

  // Ctrl/Cmd+Enter saves from anywhere in the form.
  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') submit(e)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={task ? 'Edit task' : 'New task'}
      description={task ? undefined : 'Capture it now, sort it out later.'}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <span className="muted hidden text-xs sm:block">Ctrl + Enter to save</span>
          <div className="ml-auto flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={touched && !valid}>
              {task ? 'Save changes' : 'Add task'}
            </Button>
          </div>
        </div>
      }
    >
      <form onSubmit={submit} onKeyDown={onKeyDown} className="space-y-5" noValidate>
        <Field label="Title" htmlFor="task-title">
          <Input
            id="task-title"
            autoFocus
            value={form.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="e.g. Draft the weekly update"
            aria-invalid={touched && !!errors.title}
            className={cn(touched && errors.title && 'border-rose-400 focus:border-rose-400 focus:ring-rose-500/15')}
          />
          {touched && errors.title && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.title}</p>}
        </Field>

        <Field label="Notes" htmlFor="task-notes">
          <Textarea id="task-notes" rows={2} value={form.description} onChange={(e) => set({ description: e.target.value })} placeholder="Add details (optional)" />
        </Field>

        {/* Deadline */}
        <div>
          <p className="label">Deadline</p>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {QUICK_DATES().map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => set(q.value ? { dueDate: q.value } : { dueDate: '', dueTime: '', recurrence: null, reminder: null })}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-medium transition',
                  form.dueDate === q.value
                    ? 'bg-brand-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10',
                )}
              >
                {q.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input type="date" value={form.dueDate} onChange={(e) => set(e.target.value ? { dueDate: e.target.value } : { dueDate: '', dueTime: '', recurrence: null, reminder: null })} aria-label="Due date" />
            <div className="relative">
              <Input type="time" value={form.dueTime} onChange={(e) => set({ dueTime: e.target.value })} disabled={!form.dueDate} aria-label="Due time" />
              {form.dueTime && (
                <button type="button" onClick={() => set({ dueTime: '' })} className="muted absolute right-9 top-1/2 -translate-y-1/2 rounded p-0.5 hover:bg-slate-100 dark:hover:bg-white/5" aria-label="Clear time">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
          {touched && errors.time && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.time}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Repeat" htmlFor="task-repeat" hint={!form.dueDate ? 'Set a deadline to repeat this task.' : form.recurrence ? 'The next one is created when you complete this.' : undefined}>
            <div className="relative">
              <Repeat className="pointer-events-none absolute left-3 top-1/2 z-[1] h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Select id="task-repeat" value={form.recurrence ?? ''} onChange={(e) => set({ recurrence: e.target.value || null })} disabled={!form.dueDate} className="pl-9">
                <option value="">Doesn’t repeat</option>
                {Object.entries(RECURRENCES).map(([k, r]) => (
                  <option key={k} value={k}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </div>
          </Field>
          <Field label="Reminder" htmlFor="task-reminder" hint={form.dueDate && !form.dueTime && form.reminder !== null ? 'Without a time, reminders use 9:00 AM.' : undefined}>
            <div className="relative">
              <Bell className="pointer-events-none absolute left-3 top-1/2 z-[1] h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Select
                id="task-reminder"
                value={form.reminder ?? ''}
                onChange={(e) => set({ reminder: e.target.value === '' ? null : Number(e.target.value) })}
                disabled={!form.dueDate}
                className="pl-9"
              >
                <option value="">No reminder</option>
                {REMINDERS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </div>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" htmlFor="task-cat">
            <Select id="task-cat" value={form.category} onChange={(e) => set({ category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Priority">
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(PRIORITIES).map(([key, p]) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => set({ priority: key })}
                  aria-pressed={form.priority === key}
                  className={cn(
                    'flex h-[42px] items-center justify-center gap-1.5 rounded-xl border text-sm font-medium transition',
                    form.priority === key
                      ? 'border-brand-500 bg-brand-500/10 text-brand-700 dark:text-brand-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5',
                  )}
                >
                  <span className={cn('h-2 w-2 rounded-full', p.dot)} />
                  {p.label}
                </button>
              ))}
            </div>
          </Field>
        </div>

        <Field label="Tags" htmlFor="task-tags">
          <TagInput id="task-tags" value={form.tags} onChange={(tags) => set({ tags })} suggestions={tagSuggestions} />
        </Field>

        {/* Subtasks */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p className="label mb-0">Subtasks</p>
            {form.subtasks.length > 0 && (
              <span className="muted text-xs tabular-nums">
                {form.subtasks.filter((s) => s.done).length}/{form.subtasks.length} done
              </span>
            )}
          </div>
          <ul className="space-y-1">
            <AnimatePresence initial={false}>
              {form.subtasks.map((s, i) => (
                <motion.li
                  key={s.id}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="group flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-slate-50 dark:hover:bg-white/[.03]"
                >
                  <Checkbox checked={s.done} onChange={() => set({ subtasks: form.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })} label={`Toggle ${s.title}`} />
                  <input
                    value={s.title}
                    onChange={(e) => set({ subtasks: form.subtasks.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)) })}
                    onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                    className={cn('flex-1 bg-transparent text-sm focus:outline-none', s.done && 'text-slate-400 line-through')}
                    aria-label={`Subtask ${i + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => set({ subtasks: form.subtasks.filter((x) => x.id !== s.id) })}
                    className="muted rounded p-1 opacity-0 transition hover:text-rose-600 group-hover:opacity-100 focus:opacity-100"
                    aria-label={`Remove subtask ${s.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <div className="mt-1 flex gap-2">
            <Input
              value={subText}
              onChange={(e) => setSubText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !(e.ctrlKey || e.metaKey)) {
                  e.preventDefault()
                  addSubtask()
                }
              }}
              placeholder="Add a step and press Enter"
              className="h-9 py-1.5"
            />
            <Button type="button" variant="secondary" size="icon" className="h-9 w-9" onClick={addSubtask} aria-label="Add subtask">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}
