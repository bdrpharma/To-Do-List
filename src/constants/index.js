import { LayoutDashboard, ListChecks, CalendarDays, BookOpen, Smile, BarChart3, Settings } from 'lucide-react'

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/journal', label: 'Journal', icon: BookOpen },
  { to: '/mood', label: 'Mood Tracker', icon: Smile },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

/** Mood is a polarity scale (rough ↔ great), so it uses a diverging ramp with a neutral midpoint. */
export const MOODS = [
  { value: 1, label: 'Rough', emoji: '😣', color: 'var(--mood-1)' },
  { value: 2, label: 'Low', emoji: '😕', color: 'var(--mood-2)' },
  { value: 3, label: 'Okay', emoji: '😐', color: 'var(--mood-3)' },
  { value: 4, label: 'Good', emoji: '🙂', color: 'var(--mood-4)' },
  { value: 5, label: 'Great', emoji: '😄', color: 'var(--mood-5)' },
]
export const moodOf = (value) => MOODS.find((m) => m.value === Math.round(value))

export const PRIORITIES = {
  high: { label: 'High', className: 'bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400', dot: 'bg-rose-500' },
  medium: { label: 'Medium', className: 'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400', dot: 'bg-amber-500' },
  low: { label: 'Low', className: 'bg-slate-500/10 text-slate-600 ring-slate-500/20 dark:text-slate-400', dot: 'bg-slate-400' },
}

export const CATEGORIES = ['Work', 'Personal', 'Health', 'Learning', 'Errands']

export const ACCENTS = [
  { id: 'violet', swatch: '#8b5cf6' },
  { id: 'blue', swatch: '#3b82f6' },
  { id: 'emerald', swatch: '#10b981' },
  { id: 'rose', swatch: '#f43f5e' },
  { id: 'amber', swatch: '#f59e0b' },
]

export const JOURNAL_PROMPTS = [
  'What made today meaningful?',
  'What is one thing you learned today?',
  'What are you grateful for right now?',
  'What drained your energy, and what restored it?',
  'What would make tomorrow great?',
  'Describe a small win you had today.',
  'What is on your mind that you have not said out loud?',
]
