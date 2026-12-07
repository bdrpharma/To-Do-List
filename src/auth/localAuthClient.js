/**
 * Local, device-only authentication for DayFlow — DEMO USE ONLY.
 *
 * Accounts and sessions live in this browser's localStorage. Passwords are hashed
 * (PBKDF2-SHA256, 100k iterations, per-user salt) but anyone with access to the device
 * or its browser storage can still read or modify all local data. See docs/AUTH.md.
 *
 * The API mirrors the shape of `supabase.auth` (`{ data, error }` results, onAuthStateChange),
 * so a Supabase-backed client can replace this file without touching the UI.
 */
import { uid } from '@/utils/id'
import { PBKDF2_ITERATIONS, hashPassword, newSalt, randomBytes, randomToken, safeEqual, sha256Hex } from './crypto'
import { AUTH_KEYS, inheritDevicePrefs, migrateLegacyData, readJSON, removeUserData, writeJSON } from './storage'
import { normalizeEmail, validateEmail, validateName, validateNewPassword } from './validation'

export const DEMO_ACCOUNT = Object.freeze({ id: 'demo-user', email: 'demo@dayflow.com', password: 'DayFlow@123', name: 'Demo User' })

const SESSION_TTL_MS = 30 * 24 * 3600_000
const RESET_TTL_MS = 15 * 60_000
const MAX_RESET_ATTEMPTS = 5
const LOCK_AFTER_FAILURES = 5
const BASE_LOCK_MS = 30_000
const MAX_LOCK_MS = 15 * 60_000
const AVATAR_COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f43f5e', '#f59e0b', '#06b6d4', '#ec4899']

export class AuthError extends Error {
  constructor(code, message, field = null) {
    super(message)
    this.name = 'AuthError'
    this.code = code
    this.field = field // which form field the error belongs to, if any
  }
}

const ok = (data = {}) => ({ data, error: null })
const fail = (code, message, field) => ({ data: null, error: new AuthError(code, message, field) })

/* ---------------- persistence ---------------- */

const loadUsers = () => readJSON(localStorage, AUTH_KEYS.users, [])
const saveUsers = (list) => writeJSON(localStorage, AUTH_KEYS.users, list)
const findByEmail = (email) => loadUsers().find((u) => u.email === normalizeEmail(email))
const findById = (id) => loadUsers().find((u) => u.id === id)
const patchUser = (id, patch) => {
  const list = loadUsers().map((u) => (u.id === id ? { ...u, ...patch } : u))
  saveUsers(list)
  return list.find((u) => u.id === id)
}

export const toPublicUser = (u) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  avatarColor: u.avatarColor,
  createdAt: u.createdAt,
  lastSignInAt: u.lastSignInAt ?? null,
  isDemo: u.id === DEMO_ACCOUNT.id,
})

/* ---------------- sessions ---------------- */

function readStoredSession() {
  return readJSON(localStorage, AUTH_KEYS.session, null) ?? readJSON(sessionStorage, AUTH_KEYS.session, null)
}

function clearStoredSession() {
  localStorage.removeItem(AUTH_KEYS.session)
  sessionStorage.removeItem(AUTH_KEYS.session)
}

/** "Remember me" keeps the session in localStorage (survives restarts); otherwise it lasts for this tab. */
function startSession(user, remember) {
  const stored = {
    userId: user.id,
    token: randomToken(),
    version: user.sessionVersion,
    remember: !!remember,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
  }
  clearStoredSession()
  writeJSON(remember ? localStorage : sessionStorage, AUTH_KEYS.session, stored)
  return stored
}

/** The current valid session, or null (invalid/expired sessions are cleared). */
function currentSession() {
  const stored = readStoredSession()
  if (!stored) return null
  const user = findById(stored.userId)
  const valid = user && stored.version === user.sessionVersion && new Date(stored.expiresAt) > new Date()
  if (!valid) {
    clearStoredSession()
    return null
  }
  return { user: toPublicUser(user), token: stored.token, expiresAt: stored.expiresAt, remember: stored.remember }
}

function currentUserRecord() {
  const s = currentSession()
  return s ? findById(s.user.id) : null
}

/* ---------------- events ---------------- */

const listeners = new Set()
const emit = (event) => {
  const session = currentSession()
  listeners.forEach((cb) => cb(event, session))
}

if (typeof window !== 'undefined') {
  // Keep tabs in sync: signing in/out or changing a password elsewhere updates this tab.
  window.addEventListener('storage', (e) => {
    if (e.key === AUTH_KEYS.session || e.key === AUTH_KEYS.users || e.key === null) emit('SESSION_SYNC')
  })
}

/* ---------------- lockout ---------------- */

const loadAttempts = () => readJSON(localStorage, AUTH_KEYS.attempts, {})
function lockRemainingMs(email) {
  const a = loadAttempts()[email]
  return a?.lockedUntil ? Math.max(0, new Date(a.lockedUntil) - Date.now()) : 0
}
function recordFailure(email) {
  const all = loadAttempts()
  const count = (all[email]?.count ?? 0) + 1
  const lockedUntil =
    count >= LOCK_AFTER_FAILURES ? new Date(Date.now() + Math.min(MAX_LOCK_MS, BASE_LOCK_MS * 2 ** (count - LOCK_AFTER_FAILURES))).toISOString() : null
  all[email] = { count, lockedUntil }
  writeJSON(localStorage, AUTH_KEYS.attempts, all)
  return { count, lockedUntil }
}
function clearFailures(email) {
  const all = loadAttempts()
  delete all[email]
  writeJSON(localStorage, AUTH_KEYS.attempts, all)
}
const formatWait = (ms) => (ms >= 60_000 ? `${Math.ceil(ms / 60_000)} min` : `${Math.ceil(ms / 1000)} s`)

/* ---------------- helpers ---------------- */

async function createPasswordFields(password) {
  const salt = newSalt()
  return { salt, iterations: PBKDF2_ITERATIONS, passwordHash: await hashPassword(password, salt, PBKDF2_ITERATIONS) }
}

async function verifyPassword(user, password) {
  // Hash even for unknown users so response time doesn't reveal which emails exist.
  const salt = user?.salt ?? '00'.repeat(16)
  const hash = await hashPassword(password ?? '', salt, user?.iterations ?? PBKDF2_ITERATIONS)
  return !!user && safeEqual(hash, user.passwordHash)
}

const sixDigitCode = () => {
  const n = new DataView(randomBytes(4).buffer).getUint32(0) % 1_000_000
  return String(n).padStart(6, '0')
}

async function ensureDemoUser() {
  if (findById(DEMO_ACCOUNT.id)) return
  const now = new Date().toISOString()
  const demo = {
    id: DEMO_ACCOUNT.id,
    email: DEMO_ACCOUNT.email,
    name: DEMO_ACCOUNT.name,
    avatarColor: AVATAR_COLORS[0],
    sessionVersion: 1,
    createdAt: now,
    lastSignInAt: null,
    ...(await createPasswordFields(DEMO_ACCOUNT.password)),
  }
  saveUsers([demo, ...loadUsers().filter((u) => u.email !== demo.email)])
}

/* ---------------- public API ---------------- */

let initPromise = null

export const localAuthClient = {
  /** Prepare storage (demo account, legacy-data migration) and return the current session. */
  async init() {
    initPromise ??= (async () => {
      await ensureDemoUser()
      migrateLegacyData(DEMO_ACCOUNT.id)
    })()
    await initPromise
    return ok({ session: currentSession() })
  },

  async getSession() {
    return ok({ session: currentSession() })
  },

  onAuthStateChange(callback) {
    listeners.add(callback)
    return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } }
  },

  async signUp({ name, email, password, remember = true }) {
    const nameError = validateName(name)
    if (nameError) return fail('invalid_name', nameError, 'name')
    const emailError = validateEmail(email)
    if (emailError) return fail('invalid_email', emailError, 'email')
    const passwordError = validateNewPassword(password)
    if (passwordError) return fail('weak_password', passwordError, 'password')
    if (findByEmail(email)) return fail('email_taken', 'An account with this email already exists on this device. Try signing in.', 'email')

    const now = new Date().toISOString()
    const user = {
      id: uid(),
      email: normalizeEmail(email),
      name: name.trim(),
      avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
      sessionVersion: 1,
      createdAt: now,
      lastSignInAt: now,
      ...(await createPasswordFields(password)),
    }
    // Re-check after the async hash in case another tab registered the same email meanwhile.
    if (findByEmail(email)) return fail('email_taken', 'An account with this email already exists on this device. Try signing in.', 'email')
    saveUsers([...loadUsers(), user])
    inheritDevicePrefs(user.id)
    startSession(user, remember)
    emit('SIGNED_IN')
    return ok({ user: toPublicUser(user), session: currentSession() })
  },

  async signInWithPassword({ email, password, remember = true }) {
    const emailError = validateEmail(email)
    if (emailError) return fail('invalid_email', emailError, 'email')
    if (!password) return fail('missing_password', 'Enter your password.', 'password')

    const key = normalizeEmail(email)
    const wait = lockRemainingMs(key)
    if (wait) return fail('too_many_attempts', `Too many failed attempts. Try again in ${formatWait(wait)}.`)

    const user = findByEmail(key)
    if (!(await verifyPassword(user, password))) {
      const { count, lockedUntil } = recordFailure(key)
      if (lockedUntil) return fail('too_many_attempts', `Too many failed attempts. Try again in ${formatWait(new Date(lockedUntil) - Date.now())}.`)
      const left = LOCK_AFTER_FAILURES - count
      return fail('invalid_credentials', `Incorrect email or password.${left <= 2 ? ` ${left} attempt${left === 1 ? '' : 's'} left before a short lockout.` : ''}`)
    }

    clearFailures(key)
    const updated = patchUser(user.id, { lastSignInAt: new Date().toISOString() })
    startSession(updated, remember)
    emit('SIGNED_IN')
    return ok({ user: toPublicUser(updated), session: currentSession() })
  },

  async signOut() {
    clearStoredSession()
    emit('SIGNED_OUT')
    return ok()
  },

  /**
   * Start a password reset. There is no email server, so the one-time code is returned
   * to the caller and shown on screen ("demo delivery"). A real backend would email it.
   */
  async requestPasswordReset(email) {
    const emailError = validateEmail(email)
    if (emailError) return fail('invalid_email', emailError, 'email')
    const user = findByEmail(email)
    if (!user) return fail('user_not_found', 'No account with this email exists on this device.', 'email')
    const code = sixDigitCode()
    const expiresAt = new Date(Date.now() + RESET_TTL_MS).toISOString()
    patchUser(user.id, { resetCodeHash: await sha256Hex(`${user.id}:${code}`), resetExpiresAt: expiresAt, resetAttempts: 0 })
    return ok({ email: user.email, code, expiresAt })
  },

  async resetPassword({ email, code, password }) {
    const emailError = validateEmail(email)
    if (emailError) return fail('invalid_email', emailError, 'email')
    if (!/^\d{6}$/.test((code ?? '').trim())) return fail('invalid_code', 'Enter the 6-digit code.', 'code')
    const passwordError = validateNewPassword(password)
    if (passwordError) return fail('weak_password', passwordError, 'password')

    const user = findByEmail(email)
    if (!user || !user.resetCodeHash) return fail('no_reset', 'No reset was requested for this email. Request a new code.', 'code')
    if (new Date(user.resetExpiresAt) < new Date()) {
      patchUser(user.id, { resetCodeHash: null, resetExpiresAt: null, resetAttempts: 0 })
      return fail('code_expired', 'This code has expired. Request a new one.', 'code')
    }
    if ((user.resetAttempts ?? 0) >= MAX_RESET_ATTEMPTS) {
      patchUser(user.id, { resetCodeHash: null, resetExpiresAt: null, resetAttempts: 0 })
      return fail('too_many_attempts', 'Too many wrong codes. Request a new one.', 'code')
    }
    if (!safeEqual(await sha256Hex(`${user.id}:${code.trim()}`), user.resetCodeHash)) {
      patchUser(user.id, { resetAttempts: (user.resetAttempts ?? 0) + 1 })
      return fail('invalid_code', 'That code isn’t right. Check it and try again.', 'code')
    }

    patchUser(user.id, {
      ...(await createPasswordFields(password)),
      sessionVersion: (user.sessionVersion ?? 1) + 1, // signs out every existing session
      resetCodeHash: null,
      resetExpiresAt: null,
      resetAttempts: 0,
    })
    clearFailures(user.email)
    emit('PASSWORD_RECOVERY')
    return ok()
  },

  async updateProfile({ name }) {
    const user = currentUserRecord()
    if (!user) return fail('not_authenticated', 'Your session has ended. Sign in again.')
    const nameError = validateName(name)
    if (nameError) return fail('invalid_name', nameError, 'name')
    patchUser(user.id, { name: name.trim() })
    emit('USER_UPDATED')
    return ok({ user: currentSession().user })
  },

  async updateEmail({ email, password }) {
    const user = currentUserRecord()
    if (!user) return fail('not_authenticated', 'Your session has ended. Sign in again.')
    const emailError = validateEmail(email)
    if (emailError) return fail('invalid_email', emailError, 'email')
    if (normalizeEmail(email) === user.email) return fail('same_email', 'That’s already your email.', 'email')
    if (findByEmail(email)) return fail('email_taken', 'Another account on this device already uses this email.', 'email')
    if (!(await verifyPassword(user, password))) return fail('invalid_password', 'Your password is incorrect.', 'password')
    patchUser(user.id, { email: normalizeEmail(email) })
    emit('USER_UPDATED')
    return ok({ user: currentSession().user })
  },

  async changePassword({ currentPassword, newPassword }) {
    const user = currentUserRecord()
    if (!user) return fail('not_authenticated', 'Your session has ended. Sign in again.')
    if (!(await verifyPassword(user, currentPassword))) return fail('invalid_password', 'Your current password is incorrect.', 'currentPassword')
    const passwordError = validateNewPassword(newPassword)
    if (passwordError) return fail('weak_password', passwordError, 'newPassword')
    if (newPassword === currentPassword) return fail('same_password', 'Choose a password different from your current one.', 'newPassword')
    const remember = readStoredSession()?.remember ?? true
    const updated = patchUser(user.id, { ...(await createPasswordFields(newPassword)), sessionVersion: (user.sessionVersion ?? 1) + 1 })
    startSession(updated, remember) // keep this tab signed in; other sessions are invalidated
    emit('USER_UPDATED')
    return ok()
  },

  /** Permanently delete the signed-in account and all of its data on this device. */
  async deleteAccount({ password }) {
    const user = currentUserRecord()
    if (!user) return fail('not_authenticated', 'Your session has ended. Sign in again.')
    if (user.id === DEMO_ACCOUNT.id) return fail('forbidden', 'The demo account can’t be deleted. Use “Restore demo data” to reset it instead.')
    if (!(await verifyPassword(user, password))) return fail('invalid_password', 'Your password is incorrect.', 'password')
    saveUsers(loadUsers().filter((u) => u.id !== user.id))
    removeUserData(user.id)
    clearStoredSession()
    emit('SIGNED_OUT')
    return ok()
  },
}
