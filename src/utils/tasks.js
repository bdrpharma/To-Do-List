/**
 * Pure task logic: normalization, recurrence, sorting, search, reminders and iCalendar export.
 * No React here, so it can be reasoned about (and tested) in isolation.
 */
import { addDays, diffDays, fromKey, toKey, todayKey } from './date'

export const RECURRENCES = {
  daily: { label: 'Every day', short: 'Daily' },
  weekdays: { label: 'Every weekday (Mon–Fri)', short: 'Weekdays' },
  weekly: { label: 'Every week', short: 'Weekly' },
  biweekly: { label: 'Every 2 weeks', short: 'Bi-weekly' },
  monthly: { label: 'Every month', short: 'Monthly' },
}

/** Minutes before the deadline. */
export const REMINDERS = [
  { value: 0, label: 'At deadline' },
  { value: 15, label: '15 minutes before' },
  { value: 60, label: '1 hour before' },
  { value: 1440, label: '1 day before' },
]

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }
const DEFAULT_TIME = '09:00' // reminders for date-only tasks fire relative to 9am

/** Fill in fields added after v1 so old/imported data keeps working. */
export function normalizeTask(t) {
  return {
    description: '',
    category: 'Personal',
    dueDate: '',
    dueTime: '',
    reminder: null,
    reminderSentFor: null,
    nextId: null,
    completed: false,
    completedAt: null,
    createdAt: new Date().toISOString(),
    ...t,
    tags: Array.isArray(t.tags) ? t.tags : [],
    subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
    priority: PRIORITY_RANK[t.priority] !== undefined ? t.priority : 'medium',
    recurrence: RECURRENCES[t.recurrence] ? t.recurrence : null,
  }
}

export const cleanTag = (s) =>
  s.trim().toLowerCase().replace(/^#+/, '').replace(/\s+/g, '-').replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, 24)

/** One recurrence step from a date key. */
export function stepDate(key, recurrence) {
  const d = fromKey(key)
  switch (recurrence) {
    case 'daily':
      return toKey(addDays(d, 1))
    case 'weekdays': {
      let n = addDays(d, 1)
      while (n.getDay() === 0 || n.getDay() === 6) n = addDays(n, 1)
      return toKey(n)
    }
    case 'weekly':
      return toKey(addDays(d, 7))
    case 'biweekly':
      return toKey(addDays(d, 14))
    case 'monthly': {
      // Keep the original day-of-month, clamped to the target month's length (Jan 31 → Feb 28).
      const day = d.getDate()
      const target = new Date(d.getFullYear(), d.getMonth() + 1, 1)
      const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
      target.setDate(Math.min(day, last))
      return toKey(target)
    }
    default:
      return null
  }
}

/**
 * Next due date after completing an occurrence due on `key`.
 * Rolls forward past missed occurrences so the next one is never in the past.
 */
export function nextDueDate(key, recurrence, today = todayKey()) {
  if (!key || !RECURRENCES[recurrence]) return null
  let next = stepDate(key, recurrence)
  for (let i = 0; next < today && i < 2000; i++) next = stepDate(next, recurrence)
  return next
}

/**
 * Projected future occurrences of an open recurring task within [from, to] (date keys),
 * excluding the task's own due date. Used to preview a series on the calendar.
 */
export function projectOccurrences(task, from, to, limit = 62) {
  if (!task.recurrence || task.completed || !task.dueDate) return []
  const out = []
  let next = stepDate(task.dueDate, task.recurrence)
  for (let i = 0; next && next <= to && i < 400 && out.length < limit; i++) {
    if (next >= from) out.push(next)
    next = stepDate(next, task.recurrence)
  }
  return out
}

/** The deadline as a Date (date-only tasks count as end of day for overdue purposes). */
export function deadlineOf(task) {
  if (!task.dueDate) return null
  const d = fromKey(task.dueDate)
  if (task.dueTime) {
    const [h, m] = task.dueTime.split(':').map(Number)
    d.setHours(h, m, 0, 0)
  } else d.setHours(23, 59, 59, 999)
  return d
}

/** When the reminder should fire, or null. */
export function reminderAt(task) {
  if (task.reminder === null || task.reminder === undefined || !task.dueDate || task.completed) return null
  const d = fromKey(task.dueDate)
  const [h, m] = (task.dueTime || DEFAULT_TIME).split(':').map(Number)
  d.setHours(h, m, 0, 0)
  return new Date(d.getTime() - task.reminder * 60000)
}

/** Identifies a specific reminder so editing the deadline re-arms it. */
export const reminderKey = (t) => `${t.dueDate}T${t.dueTime || DEFAULT_TIME}|${t.reminder}`

export const isOverdueNow = (task, now = new Date()) => !task.completed && !!task.dueDate && deadlineOf(task) < now

export const subtaskProgress = (task) => {
  const total = task.subtasks?.length ?? 0
  const done = task.subtasks?.filter((s) => s.done).length ?? 0
  return { total, done, pct: total ? done / total : 0 }
}

/** Free-text search across title, notes, category, tags and subtasks. "#tag" matches tags only. */
export function matchesQuery(task, query) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const terms = q.split(/\s+/)
  return terms.every((term) => {
    if (term.startsWith('#')) return task.tags.some((t) => t.startsWith(term.slice(1)))
    return (
      task.title.toLowerCase().includes(term) ||
      task.description.toLowerCase().includes(term) ||
      task.category.toLowerCase().includes(term) ||
      task.tags.some((t) => t.includes(term)) ||
      task.subtasks.some((s) => s.title.toLowerCase().includes(term))
    )
  })
}

const dueSortKey = (t) => (t.dueDate ? `${t.dueDate}T${t.dueTime || '99:99'}` : '9999-99-99')

export const SORTS = {
  due: { label: 'Deadline', fn: (a, b) => dueSortKey(a).localeCompare(dueSortKey(b)) },
  priority: { label: 'Priority', fn: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || dueSortKey(a).localeCompare(dueSortKey(b)) },
  created: { label: 'Date added', fn: (a, b) => b.createdAt.localeCompare(a.createdAt) },
  title: { label: 'Title (A–Z)', fn: (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }) },
  completed: { label: 'Recently completed', fn: (a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '') },
}

/** Sort with open tasks first; `dir` = 'asc' | 'desc' flips the chosen key only. */
export function sortTasks(list, sort = 'due', dir = 'asc') {
  const fn = (SORTS[sort] ?? SORTS.due).fn
  const sign = dir === 'desc' ? -1 : 1
  return [...list].sort((a, b) => a.completed - b.completed || sign * fn(a, b))
}

export const collectTags = (tasks) => {
  const counts = new Map()
  tasks.forEach((t) => t.tags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1)))
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag, count]) => ({ tag, count }))
}

/** Human description of when something is due, e.g. "Today · 3:00 PM". */
export function dueLabel(task, relative) {
  if (!task.dueDate) return ''
  const day = relative(task.dueDate)
  if (!task.dueTime) return day
  const [h, m] = task.dueTime.split(':').map(Number)
  const time = new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  return `${day} · ${time}`
}

export const daysUntil = (task) => (task.dueDate ? diffDays(todayKey(), task.dueDate) : null)

/* ---------------- iCalendar (.ics) export ---------------- */

const RRULES = {
  daily: 'FREQ=DAILY',
  weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
  weekly: 'FREQ=WEEKLY',
  biweekly: 'FREQ=WEEKLY;INTERVAL=2',
  monthly: 'FREQ=MONTHLY',
}

const icsEscape = (s = '') => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (c) => `\\${c}`)
const pad = (n) => String(n).padStart(2, '0')
const icsDate = (key) => key.replace(/-/g, '')
const icsDateTime = (d) =>
  `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`
const icsStamp = (d) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`

/** Fold lines at 75 octets-ish as RFC 5545 requires (approximated by characters). */
const fold = (line) => line.match(/.{1,74}/gu).join('\r\n ')

/** Build an .ics calendar of open tasks that have a due date. Timed tasks become 30-minute events. */
export function tasksToICS(tasks) {
  const now = icsStamp(new Date())
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DayFlow//Tasks//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:DayFlow Tasks']
  tasks
    .filter((t) => !t.completed && t.dueDate)
    .forEach((t) => {
      lines.push('BEGIN:VEVENT', `UID:${t.id}@dayflow`, `DTSTAMP:${now}`)
      if (t.dueTime) {
        const start = deadlineOf(t)
        lines.push(`DTSTART:${icsDateTime(start)}`, `DTEND:${icsDateTime(new Date(start.getTime() + 30 * 60000))}`)
      } else {
        lines.push(`DTSTART;VALUE=DATE:${icsDate(t.dueDate)}`, `DTEND;VALUE=DATE:${icsDate(toKey(addDays(fromKey(t.dueDate), 1)))}`)
      }
      lines.push(`SUMMARY:${icsEscape(t.title)}`)
      const desc = [t.description, t.tags.length ? t.tags.map((x) => `#${x}`).join(' ') : '', `Priority: ${t.priority} · ${t.category}`]
        .filter(Boolean)
        .join('\n')
      lines.push(`DESCRIPTION:${icsEscape(desc)}`, `CATEGORIES:${icsEscape(t.category)}`)
      lines.push(`PRIORITY:${{ high: 1, medium: 5, low: 9 }[t.priority]}`)
      if (t.recurrence) lines.push(`RRULE:${RRULES[t.recurrence]}`)
      if (t.reminder !== null && t.reminder !== undefined) {
        lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(t.title)}`, `TRIGGER:-PT${t.reminder}M`, 'END:VALARM')
      }
      lines.push('END:VEVENT')
    })
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
