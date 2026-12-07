import { createContext, useCallback, useContext, useMemo, useRef } from 'react'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { createSeedData, createStarterData } from '@/data/seed'
import { useAuth } from '@/context/AuthContext'
import { uid } from '@/utils/id'
import { todayKey } from '@/utils/date'
import { cleanTag, nextDueDate, normalizeTask } from '@/utils/tasks'

const AppDataContext = createContext(null)

const DEFAULT_PROFILE = { name: 'Alex', dailyGoal: 5, weekStartsOn: 1, desktopNotifications: false, defaultReminder: null }

const parseTasks = (v) => (Array.isArray(v) ? v.map(normalizeTask) : [])
const parseProfile = (v) => ({ ...DEFAULT_PROFILE, ...(v ?? {}) })
const localNow = () => `${todayKey()}T${new Date().toTimeString().slice(0, 8)}`

/** Clean user-supplied task fields. */
function sanitize(data) {
  const out = { ...data }
  if ('title' in out) out.title = String(out.title ?? '').trim()
  if ('description' in out) out.description = String(out.description ?? '').trim()
  if ('tags' in out) out.tags = [...new Set((out.tags ?? []).map(cleanTag).filter(Boolean))]
  if ('subtasks' in out)
    out.subtasks = (out.subtasks ?? [])
      .map((s) => ({ id: s.id ?? uid(), title: String(s.title ?? '').trim(), done: !!s.done }))
      .filter((s) => s.title)
  if ('dueDate' in out && !out.dueDate) {
    // Without a date there is nothing to repeat from or remind about.
    out.dueDate = ''
    out.dueTime = ''
    out.recurrence = null
    out.reminder = null
  }
  return out
}

export function AppDataProvider({ children }) {
  const { user } = useAuth()

  // First visit for this user: the demo account gets rich sample data, new accounts a clean starter set.
  // Seeded once, lazily, only for keys that have never been stored.
  const seedRef = useRef(null)
  const seed = () => (seedRef.current ??= user?.isDemo ? createSeedData() : createStarterData())

  const [tasks, setTasks] = useLocalStorage('tasks', () => seed().tasks, { parse: parseTasks })
  const [journal, setJournal] = useLocalStorage('journal', () => seed().journal)
  const [moods, setMoods] = useLocalStorage('moods', () => seed().moods)
  const [storedProfile, setProfile] = useLocalStorage('profile', DEFAULT_PROFILE, { parse: parseProfile })
  // The display name belongs to the account; everything else in the profile is a per-user preference.
  const profile = useMemo(() => ({ ...storedProfile, name: user?.name ?? storedProfile.name }), [storedProfile, user?.name])

  // Latest tasks for actions that must compute a result synchronously (e.g. to show an Undo toast).
  const tasksRef = useRef(tasks)
  tasksRef.current = tasks

  /* ---------- Tasks ---------- */
  const addTask = useCallback(
    (data) => {
      const task = normalizeTask({
        ...sanitize({ category: 'Personal', priority: 'medium', dueDate: todayKey(), ...data }),
        id: uid(),
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
      })
      setTasks((prev) => [task, ...prev])
      return task
    },
    [setTasks],
  )

  const updateTask = useCallback(
    (id, patch) => setTasks((prev) => prev.map((t) => (t.id === id ? normalizeTask({ ...t, ...sanitize(patch) }) : t))),
    [setTasks],
  )

  /**
   * Complete or reopen a task. Completing a recurring task schedules its next occurrence;
   * reopening removes that occurrence again if it hasn't been touched.
   * Returns { completed, next } describing what happened.
   */
  const toggleTask = useCallback(
    (id) => {
      const t = tasksRef.current.find((x) => x.id === id)
      if (!t) return { completed: false, next: null }

      if (!t.completed) {
        const alreadySpawned = t.nextId && tasksRef.current.some((x) => x.id === t.nextId)
        const next =
          t.recurrence && t.dueDate && !alreadySpawned
            ? normalizeTask({
                ...t,
                id: uid(),
                seriesId: t.seriesId ?? t.id,
                dueDate: nextDueDate(t.dueDate, t.recurrence),
                completed: false,
                completedAt: null,
                nextId: null,
                reminderSentFor: null,
                overdueSentFor: null,
                subtasks: t.subtasks.map((s) => ({ ...s, id: uid(), done: false })),
                createdAt: new Date().toISOString(),
              })
            : null
        const completedAt = localNow()
        setTasks((prev) => {
          const updated = prev.map((x) => (x.id === id ? { ...x, completed: true, completedAt, nextId: next ? next.id : x.nextId } : x))
          return next ? [next, ...updated] : updated
        })
        tasksRef.current = next ? [next, ...tasksRef.current] : tasksRef.current
        return { completed: true, next }
      }

      setTasks((prev) => {
        const spawned = t.nextId && prev.find((x) => x.id === t.nextId)
        const removeSpawn = spawned && !spawned.completed
        return prev
          .filter((x) => !(removeSpawn && x.id === t.nextId))
          .map((x) => (x.id === id ? { ...x, completed: false, completedAt: null, nextId: removeSpawn ? null : x.nextId } : x))
      })
      return { completed: false, next: null }
    },
    [setTasks],
  )

  /** Delete and return a snapshot that `restoreTasks` can put back (for Undo). */
  const deleteTasks = useCallback(
    (ids) => {
      const set = new Set(ids)
      const snapshot = tasksRef.current.map((task, index) => ({ task, index })).filter(({ task }) => set.has(task.id))
      setTasks((prev) => prev.filter((t) => !set.has(t.id)))
      return snapshot
    },
    [setTasks],
  )
  const deleteTask = useCallback((id) => deleteTasks([id]), [deleteTasks])

  const restoreTasks = useCallback(
    (snapshot) =>
      setTasks((prev) => {
        const next = prev.filter((t) => !snapshot.some((s) => s.task.id === t.id))
        snapshot.forEach(({ task, index }) => next.splice(Math.min(index, next.length), 0, task))
        return next
      }),
    [setTasks],
  )

  const duplicateTask = useCallback(
    (id) => {
      const t = tasksRef.current.find((x) => x.id === id)
      if (!t) return null
      const { id: _id, completed: _c, completedAt: _ca, nextId: _n, seriesId: _s, reminderSentFor: _r, ...rest } = t
      return addTask({ ...rest, title: `${t.title} (copy)`, subtasks: t.subtasks.map((s) => ({ ...s, id: uid(), done: false })) })
    },
    [addTask],
  )

  const toggleSubtask = useCallback(
    (taskId, subId) =>
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, subtasks: t.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)) } : t)),
      ),
    [setTasks],
  )

  /** Bulk complete open tasks; recurring ones schedule their next occurrence like a normal toggle. */
  const completeTasks = useCallback(
    (ids) => {
      const results = ids.map((id) => {
        const t = tasksRef.current.find((x) => x.id === id)
        return t && !t.completed ? toggleTask(id) : null
      })
      return results.filter(Boolean)
    },
    [toggleTask],
  )

  const rescheduleTasks = useCallback(
    (ids, dueDate) => {
      const set = new Set(ids)
      const before = tasksRef.current.filter((t) => set.has(t.id)).map((t) => ({ id: t.id, dueDate: t.dueDate }))
      setTasks((prev) => prev.map((t) => (set.has(t.id) ? normalizeTask({ ...t, ...sanitize({ dueDate }) }) : t)))
      return before
    },
    [setTasks],
  )

  const markTasks = useCallback(
    (patches) => {
      const byId = new Map(patches.map((p) => [p.id, p]))
      setTasks((prev) => prev.map((t) => (byId.has(t.id) ? { ...t, ...byId.get(t.id) } : t)))
    },
    [setTasks],
  )

  /* ---------- Journal ---------- */
  const saveEntry = useCallback(
    (entry) => {
      const now = new Date().toISOString()
      if (entry.id) {
        setJournal((prev) => prev.map((e) => (e.id === entry.id ? { ...e, ...entry, updatedAt: now } : e)))
        return entry
      }
      const created = { tags: [], mood: null, ...entry, id: uid(), createdAt: now, updatedAt: now }
      setJournal((prev) => [created, ...prev])
      return created
    },
    [setJournal],
  )

  const deleteEntry = useCallback((id) => setJournal((prev) => prev.filter((e) => e.id !== id)), [setJournal])

  /* ---------- Mood ---------- */
  const setMood = useCallback(
    (key, value, note) => setMoods((prev) => ({ ...prev, [key]: { value, note: note ?? prev[key]?.note ?? '' } })),
    [setMoods],
  )
  const clearMood = useCallback(
    (key) =>
      setMoods((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      }),
    [setMoods],
  )

  /* ---------- Data management ---------- */
  const exportData = useCallback(
    () => ({ app: 'DayFlow', version: 2, exportedAt: new Date().toISOString(), tasks, journal, moods, profile }),
    [tasks, journal, moods, profile],
  )

  const importData = useCallback(
    (data) => {
      if (!data || !Array.isArray(data.tasks) || !Array.isArray(data.journal) || typeof data.moods !== 'object') {
        throw new Error('This file is not a DayFlow export.')
      }
      setTasks(parseTasks(data.tasks))
      setJournal(data.journal)
      setMoods(data.moods)
      if (data.profile) setProfile(parseProfile(data.profile))
    },
    [setTasks, setJournal, setMoods, setProfile],
  )

  const resetDemo = useCallback(() => {
    const fresh = createSeedData()
    setTasks(parseTasks(fresh.tasks))
    setJournal(fresh.journal)
    setMoods(fresh.moods)
  }, [setTasks, setJournal, setMoods])

  const clearAll = useCallback(() => {
    setTasks([])
    setJournal([])
    setMoods({})
  }, [setTasks, setJournal, setMoods])

  const value = useMemo(
    () => ({
      tasks, addTask, updateTask, toggleTask, deleteTask, deleteTasks, restoreTasks, duplicateTask, toggleSubtask,
      completeTasks, rescheduleTasks, markTasks,
      journal, saveEntry, deleteEntry,
      moods, setMood, clearMood,
      profile, setProfile,
      exportData, importData, resetDemo, clearAll,
    }),
    [tasks, addTask, updateTask, toggleTask, deleteTask, deleteTasks, restoreTasks, duplicateTask, toggleSubtask,
      completeTasks, rescheduleTasks, markTasks, journal, saveEntry, deleteEntry, moods, setMood, clearMood,
      profile, setProfile, exportData, importData, resetDemo, clearAll],
  )

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export const useAppData = () => {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider')
  return ctx
}
