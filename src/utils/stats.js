import { addDays, diffDays, lastNDays, todayKey, toKey } from './date'

export const wordCount = (text = '') => (text.trim() ? text.trim().split(/\s+/).length : 0)

/** Consecutive days (ending today, or yesterday if today is empty) present in `keys`. */
export const streak = (keys) => {
  const set = new Set(keys)
  let day = new Date()
  if (!set.has(toKey(day))) day = addDays(day, -1)
  let count = 0
  while (set.has(toKey(day))) {
    count++
    day = addDays(day, -1)
  }
  return count
}

export const average = (nums) => (nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0)

export const completedOn = (tasks, key) =>
  tasks.filter((t) => t.completed && t.completedAt?.slice(0, 10) === key).length

export const isOverdue = (task) => !task.completed && !!task.dueDate && diffDays(todayKey(), task.dueDate) < 0

/** Completed-task counts per day for the last n days, oldest first. */
export const completionSeries = (tasks, n) => lastNDays(n).map((key) => ({ key, value: completedOn(tasks, key) }))
