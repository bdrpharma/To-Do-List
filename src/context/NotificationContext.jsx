import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { useAppData } from '@/context/AppDataContext'
import { useToast } from '@/context/ToastContext'
import { uid } from '@/utils/id'
import { formatShort, fromKey, toKey, todayKey } from '@/utils/date'
import { isNative } from '@/native/platform'
import { cancelAllScheduledReminders, notificationsSupported, onNotificationTap, showNotification, syncScheduledReminders } from '@/native/notifications'
import { deadlineOf, isOverdueNow, reminderAt, reminderKey } from '@/utils/tasks'

const NotificationContext = createContext(null)
const MAX_ITEMS = 50
const CHECK_EVERY_MS = 30_000
const LATE_REMINDER_WINDOW = 24 * 3600_000 // still deliver a reminder missed while the app was closed
const OVERDUE_ALERT_WINDOW = 6 * 3600_000 // alert "now overdue" only for recently passed deadlines

const SCHEDULE_HORIZON_MS = 30 * 24 * 3600_000 // pre-schedule Android reminders up to 30 days ahead
const MAX_SCHEDULED = 60

const formatTime = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

export { notificationsSupported }

/**
 * In-app notification center + reminder scheduler.
 * Notifications persist in localStorage; due reminders also raise a toast and,
 * when enabled and the tab is in the background, a desktop notification.
 */
export function NotificationProvider({ children }) {
  const { tasks, profile, markTasks } = useAppData()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [items, setItems] = useLocalStorage('notifications', [])
  const [lastDigest, setLastDigest] = useLocalStorage('last-digest', '')
  const fired = useRef(new Set()) // guards against double-firing before task state updates land

  const openTask = useCallback((taskId) => navigate(taskId ? `/tasks?task=${taskId}` : '/tasks'), [navigate])

  const notify = useCallback(
    ({ type = 'info', title, body = '', taskId = null, silent = false }) => {
      const item = { id: uid(), type, title, body, taskId, createdAt: new Date().toISOString(), read: false }
      setItems((prev) => [item, ...prev].slice(0, MAX_ITEMS))
      if (silent) return item

      toast(title, type === 'reminder' || type === 'overdue' ? 'reminder' : 'info', {
        description: body,
        action: taskId ? { label: 'View', onClick: () => openTask(taskId) } : undefined,
      })

      // Web: a desktop notification when the tab is in the background. (In the Android app,
      // reminders are pre-scheduled as system notifications below, so nothing extra is shown here.)
      if (!isNative && profile.desktopNotifications && notificationsSupported() && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
        showNotification({ id: item.id, title, body, taskId, onClick: () => openTask(taskId) })
      }
      return item
    },
    [setItems, toast, profile.desktopNotifications, openTask],
  )

  // Reminder + overdue scheduler.
  const check = useCallback(() => {
    const now = new Date()
    const patches = []
    tasks.forEach((t) => {
      if (t.completed || !t.dueDate) return

      const at = reminderAt(t)
      const rKey = reminderKey(t)
      if (at && now >= at && now - at < LATE_REMINDER_WINDOW && t.reminderSentFor !== rKey && !fired.current.has(`r:${t.id}:${rKey}`)) {
        fired.current.add(`r:${t.id}:${rKey}`)
        const deadline = deadlineOf(t)
        if (now > deadline) {
          // Missed while the app was closed and already past due: the overdue alert covers it.
          patches.push({ id: t.id, reminderSentFor: rKey })
          return
        }
        const mins = Math.round((deadline - now) / 60000)
        const when = !t.dueTime ? 'due today' : mins <= 0 ? 'due now' : mins < 60 ? `due in ${mins} min` : mins < 1440 ? `due in ${Math.round(mins / 60)} h` : 'due tomorrow'
        notify({ type: 'reminder', title: `Reminder: ${t.title}`, body: when.charAt(0).toUpperCase() + when.slice(1), taskId: t.id })
        patches.push({ id: t.id, reminderSentFor: rKey })
      }

      // Timed tasks get a one-off "now overdue" alert shortly after the deadline passes.
      if (t.dueTime && isOverdueNow(t, now)) {
        const oKey = `${t.dueDate}T${t.dueTime}`
        if (now - deadlineOf(t) < OVERDUE_ALERT_WINDOW && t.overdueSentFor !== oKey && !fired.current.has(`o:${t.id}:${oKey}`)) {
          fired.current.add(`o:${t.id}:${oKey}`)
          notify({ type: 'overdue', title: `Overdue: ${t.title}`, body: 'The deadline has passed.', taskId: t.id })
          const existing = patches.find((p) => p.id === t.id)
          if (existing) existing.overdueSentFor = oKey
          else patches.push({ id: t.id, overdueSentFor: oKey })
        }
      }
    })
    if (patches.length) markTasks(patches)
  }, [tasks, notify, markTasks])

  useEffect(() => {
    check()
    const id = setInterval(check, CHECK_EVERY_MS)
    const onVisible = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [check])

  // Android app: keep upcoming reminders scheduled as system notifications so they fire
  // even when DayFlow is closed. Cleared when notifications are off or the user signs out.
  useEffect(() => {
    if (!isNative) return
    const timer = setTimeout(() => {
      if (!profile.desktopNotifications) return cancelAllScheduledReminders().catch(() => {})
      const now = new Date()
      const horizon = now.getTime() + SCHEDULE_HORIZON_MS
      const upcoming = tasks
        .map((t) => ({ t, at: reminderAt(t) }))
        .filter(({ t, at }) => at && at > now && at.getTime() < horizon && !t.completed)
        .sort((a, b) => a.at - b.at)
        .slice(0, MAX_SCHEDULED)
        .map(({ t, at }) => ({
          key: `${t.id}|${reminderKey(t)}`,
          at,
          title: `Reminder: ${t.title}`,
          body: t.dueTime ? `Due ${t.dueDate === toKey(at) ? 'at' : `${formatShort(fromKey(t.dueDate))},`} ${formatTime(t.dueTime)}` : `Due ${formatShort(fromKey(t.dueDate))}`,
          taskId: t.id,
        }))
      syncScheduledReminders(upcoming).catch(() => {})
    }, 400)
    return () => clearTimeout(timer)
  }, [tasks, profile.desktopNotifications])

  useEffect(() => (isNative ? () => void cancelAllScheduledReminders().catch(() => {}) : undefined), [])
  useEffect(() => onNotificationTap((taskId) => openTask(taskId)), [openTask])

  // Once-a-day digest of overdue and due-today work.
  const digestRan = useRef(false)
  useEffect(() => {
    const today = todayKey()
    if (digestRan.current || lastDigest === today) return
    digestRan.current = true
    setLastDigest(today)
    const now = new Date()
    const overdue = tasks.filter((t) => isOverdueNow(t, now)).length
    const dueToday = tasks.filter((t) => !t.completed && t.dueDate === today && !isOverdueNow(t, now)).length
    if (!overdue && !dueToday) return
    const parts = [dueToday && `${dueToday} due today`, overdue && `${overdue} overdue`].filter(Boolean)
    notify({ type: overdue ? 'overdue' : 'info', title: 'Your day at a glance', body: `${parts.join(' · ')}.`, silent: true })
  }, [tasks, lastDigest, setLastDigest, notify])

  const markRead = useCallback((id) => setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n))), [setItems])
  const markAllRead = useCallback(() => setItems((prev) => prev.map((n) => ({ ...n, read: true }))), [setItems])
  const remove = useCallback((id) => setItems((prev) => prev.filter((n) => n.id !== id)), [setItems])
  const clear = useCallback(() => setItems([]), [setItems])

  const value = useMemo(
    () => ({ items, unread: items.filter((n) => !n.read).length, notify, markRead, markAllRead, remove, clear, openTask }),
    [items, notify, markRead, markAllRead, remove, clear, openTask],
  )

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

export const useNotifications = () => {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider')
  return ctx
}
