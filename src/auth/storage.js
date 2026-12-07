/**
 * Storage layout
 *   dayflow:auth:users         registered accounts on this device (hashed passwords)
 *   dayflow:auth:session       persistent session ("remember me"), or sessionStorage for this tab only
 *   dayflow:auth:attempts      failed sign-in counters for lockout
 *   dayflow:u:<userId>:<key>   everything belonging to one user (tasks, journal, moods, settings…)
 *   dayflow:<key>              device-level preferences used before sign-in (theme, accent)
 */

export const AUTH_KEYS = {
  users: 'dayflow:auth:users',
  session: 'dayflow:auth:session',
  attempts: 'dayflow:auth:attempts',
  migrated: 'dayflow:auth:legacy-migrated',
}

export const userPrefix = (userId) => `dayflow:u:${userId}:`
export const userKey = (userId, key) => `${userPrefix(userId)}${key}`
export const deviceKey = (key) => `dayflow:${key}`

export function readJSON(storage, key, fallback) {
  try {
    const raw = storage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writeJSON(storage, key, value) {
  storage.setItem(key, JSON.stringify(value))
}

/** Remove every key belonging to a user. */
export function removeUserData(userId) {
  const prefix = userPrefix(userId)
  const doomed = []
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k?.startsWith(prefix)) doomed.push(k)
  }
  doomed.forEach((k) => localStorage.removeItem(k))
}

export const userHasData = (userId) => localStorage.getItem(userKey(userId, 'tasks')) !== null

/** Per-user keys written by the app before accounts existed. */
const LEGACY_USER_KEYS = ['tasks', 'journal', 'moods', 'profile', 'notifications', 'last-digest', 'task-view', 'sidebar-collapsed']
const DEVICE_PREF_KEYS = ['theme', 'accent']

/**
 * One-time migration: data saved before sign-in existed moves into `userId` (the demo account)
 * so nothing from earlier versions is lost. Theme/accent are copied (they also stay device-level).
 */
export function migrateLegacyData(userId) {
  if (localStorage.getItem(AUTH_KEYS.migrated)) return false
  let moved = false
  if (!userHasData(userId)) {
    LEGACY_USER_KEYS.forEach((key) => {
      const raw = localStorage.getItem(deviceKey(key))
      if (raw !== null) {
        localStorage.setItem(userKey(userId, key), raw)
        localStorage.removeItem(deviceKey(key))
        moved = true
      }
    })
    DEVICE_PREF_KEYS.forEach((key) => {
      const raw = localStorage.getItem(deviceKey(key))
      if (raw !== null && localStorage.getItem(userKey(userId, key)) === null) localStorage.setItem(userKey(userId, key), raw)
    })
  }
  localStorage.setItem(AUTH_KEYS.migrated, new Date().toISOString())
  return moved
}

/** New accounts start with the device's current look rather than resetting it. */
export function inheritDevicePrefs(userId) {
  DEVICE_PREF_KEYS.forEach((key) => {
    const raw = localStorage.getItem(deviceKey(key))
    if (raw !== null) localStorage.setItem(userKey(userId, key), raw)
  })
}
