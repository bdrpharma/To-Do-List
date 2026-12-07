import { isNative } from './platform'

/**
 * One notification API for both targets:
 * - web: the browser Notification API (only while a DayFlow tab is open);
 * - Android: real system notifications via @capacitor/local-notifications, which can be
 *   scheduled ahead of time and fire even when the app is closed.
 */
const LN = () => import('@capacitor/local-notifications').then((m) => m.LocalNotifications)
const CHANNEL_ID = 'reminders'

export const notificationsSupported = () => isNative || (typeof window !== 'undefined' && 'Notification' in window)

/** 'granted' | 'denied' | 'default' | 'unsupported' */
export async function getNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported'
  if (!isNative) return Notification.permission
  const { display } = await (await LN()).checkPermissions()
  return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'default'
}

export async function requestNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported'
  if (!isNative) return Notification.permission === 'granted' ? 'granted' : Notification.requestPermission()
  const ln = await LN()
  const { display } = await ln.requestPermissions()
  if (display === 'granted') await ensureChannel(ln)
  return display === 'granted' ? 'granted' : 'denied'
}

let channelReady = false
async function ensureChannel(ln) {
  if (channelReady) return
  await ln.createChannel({ id: CHANNEL_ID, name: 'Task reminders', description: 'Reminders and overdue alerts for your tasks', importance: 4, visibility: 1, vibration: true }).catch(() => {})
  channelReady = true
}

/** Stable 31-bit integer id for a string (Android notification ids are ints). */
export function notificationId(str) {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 0x01000193)
  return (h >>> 1) || 1
}

/** Show a notification now (web: only meaningful when the tab is in the background). */
export async function showNotification({ id, title, body, taskId, onClick }) {
  if (!isNative) {
    try {
      const n = new Notification(title, { body, tag: id, icon: '/favicon.svg' })
      n.onclick = () => {
        window.focus()
        onClick?.()
        n.close()
      }
    } catch {
      /* some platforms only allow notifications from a service worker */
    }
    return
  }
  const ln = await LN()
  await ensureChannel(ln)
  await ln.schedule({ notifications: [{ id: notificationId(`now:${id}`), title, body, channelId: CHANNEL_ID, extra: { taskId } }] })
}

/**
 * Android only: replace all scheduled reminders with `items`
 * ([{ key, at: Date, title, body, taskId }]). No-op on the web.
 */
export async function syncScheduledReminders(items) {
  if (!isNative) return
  const ln = await LN()
  const { pending } = await ln.getPending()
  const wanted = new Map(items.map((r) => [notificationId(`rem:${r.key}`), r]))
  const stale = pending.filter((p) => !wanted.has(p.id) || +new Date(p.schedule?.at) !== +wanted.get(p.id).at)
  if (stale.length) await ln.cancel({ notifications: stale.map((p) => ({ id: p.id })) })
  const have = new Set(pending.filter((p) => !stale.includes(p)).map((p) => p.id))
  const toAdd = [...wanted].filter(([id]) => !have.has(id))
  if (!toAdd.length) return
  await ensureChannel(ln)
  await ln.schedule({
    notifications: toAdd.map(([id, r]) => ({
      id,
      title: r.title,
      body: r.body,
      channelId: CHANNEL_ID,
      schedule: { at: r.at, allowWhileIdle: true },
      extra: { taskId: r.taskId },
    })),
  })
}

export async function cancelAllScheduledReminders() {
  if (!isNative) return
  const ln = await LN()
  const { pending } = await ln.getPending()
  if (pending.length) await ln.cancel({ notifications: pending.map((p) => ({ id: p.id })) })
}

/** Android only: call `handler(taskId)` when the user taps a notification. Returns an unsubscribe fn. */
export function onNotificationTap(handler) {
  if (!isNative) return () => {}
  let sub
  let cancelled = false
  LN().then((ln) =>
    ln.addListener('localNotificationActionPerformed', (e) => handler(e.notification?.extra?.taskId ?? null)).then((s) => (cancelled ? s.remove() : (sub = s))),
  )
  return () => {
    cancelled = true
    sub?.remove()
  }
}
