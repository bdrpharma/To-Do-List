const pad = (n) => String(n).padStart(2, '0')

/** Local-date key in YYYY-MM-DD form (never UTC, so days don't shift). */
export const toKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const fromKey = (key) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayKey = () => toKey(new Date())

export const addDays = (date, n) => {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}

export const addMonths = (date, n) => new Date(date.getFullYear(), date.getMonth() + n, 1)

export const startOfWeek = (date, weekStartsOn = 1) => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diff = (d.getDay() - weekStartsOn + 7) % 7
  return addDays(d, -diff)
}

/** Whole days from key a to key b (b − a). */
export const diffDays = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000)

/** The last `n` day keys, oldest first, ending today. */
export const lastNDays = (n) => Array.from({ length: n }, (_, i) => toKey(addDays(new Date(), i - n + 1)))

/** 6×7 grid of Dates covering the month of `date`. */
export const monthGrid = (date, weekStartsOn = 1) => {
  const first = new Date(date.getFullYear(), date.getMonth(), 1)
  const start = startOfWeek(first, weekStartsOn)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

const fmt = (opts) => new Intl.DateTimeFormat(undefined, opts)
export const formatLong = (d) => fmt({ weekday: 'long', month: 'long', day: 'numeric' }).format(d)
export const formatShort = (d) => fmt({ month: 'short', day: 'numeric' }).format(d)
export const formatMonth = (d) => fmt({ month: 'long', year: 'numeric' }).format(d)
export const formatWeekday = (d, style = 'short') => fmt({ weekday: style }).format(d)

/** "Today", "Tomorrow", "Yesterday" or a short date. */
export const relativeDay = (key) => {
  if (!key) return ''
  const diff = diffDays(todayKey(), key)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return formatShort(fromKey(key))
}

export const greeting = () => {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}
