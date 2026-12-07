import { addDays, toKey } from '@/utils/date'
import { uid } from '@/utils/id'

/** Small deterministic PRNG so the demo data looks the same on every first load. */
const rng = (seed) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

const TASK_POOL = [
  ['Finalize Q4 roadmap', 'Work', 'high'],
  ['Review pull requests', 'Work', 'medium'],
  ['Prepare sprint demo', 'Work', 'high'],
  ['Reply to client emails', 'Work', 'medium'],
  ['Update project docs', 'Work', 'low'],
  ['Morning run — 5 km', 'Health', 'medium'],
  ['Yoga session', 'Health', 'low'],
  ['Meal prep for the week', 'Health', 'medium'],
  ['Read 30 pages', 'Learning', 'low'],
  ['Finish TypeScript course module', 'Learning', 'medium'],
  ['Practice Spanish on lunch break', 'Learning', 'low'],
  ['Call mom', 'Personal', 'high'],
  ['Plan weekend trip', 'Personal', 'low'],
  ['Declutter the desk', 'Personal', 'low'],
  ['Pick up dry cleaning', 'Errands', 'low'],
  ['Buy groceries', 'Errands', 'medium'],
  ['Renew car insurance', 'Errands', 'high'],
]

const CATEGORY_TAGS = { Work: ['work'], Health: ['habit'], Learning: ['learning'] }

const JOURNAL_POOL = [
  {
    title: 'A quietly productive day',
    content:
      'Started the morning with a short run and it set the tone for everything else. Cleared most of my inbox before lunch and finally made progress on the roadmap.\n\nNoticing that I focus better when my phone is in another room. Want to keep that habit going.',
    tags: ['focus', 'habits'],
  },
  {
    title: 'Grateful for small things',
    content:
      'Coffee with an old friend this afternoon. We talked for two hours and it felt like no time at all. Reminded me to make more space for people, not just plans.',
    tags: ['gratitude', 'friends'],
  },
  {
    title: 'Hard day, honest notes',
    content:
      'Meetings ran over and I never got into deep work. Felt scattered. Tomorrow: block the morning, one priority, no context switching.',
    tags: ['reflection'],
  },
  {
    title: 'Learning something new',
    content:
      'Spent the evening on the TypeScript course. Generics finally clicked once I wrote a few utilities by hand. Writing it down so I remember the feeling of it clicking.',
    tags: ['learning'],
  },
  {
    title: 'Weekend reset',
    content:
      'Slow morning, long walk, cleaned the apartment. Planned the week ahead with three clear goals. Feeling calm and ready.',
    tags: ['planning', 'rest'],
  },
]

export function createSeedData() {
  const rand = rng(42)
  const today = new Date()
  const tasks = []

  // ~100 days of history: mostly completed tasks so analytics have shape.
  for (let i = 100; i >= 1; i--) {
    const day = addDays(today, -i)
    const count = 1 + Math.floor(rand() * 4)
    for (let j = 0; j < count; j++) {
      const [title, category, priority] = TASK_POOL[Math.floor(rand() * TASK_POOL.length)]
      // Older history is all done; the last two weeks have a few misses (overdue).
      const done = i > 14 || rand() > 0.15
      const completedAt = new Date(day)
      completedAt.setHours(9 + Math.floor(rand() * 9), Math.floor(rand() * 60))
      tasks.push({
        id: uid(),
        title,
        description: '',
        category,
        priority,
        tags: CATEGORY_TAGS[category] ?? [],
        dueDate: toKey(day),
        completed: done,
        completedAt: done ? `${toKey(day)}T${completedAt.toTimeString().slice(0, 8)}` : null,
        createdAt: addDays(day, -1).toISOString(),
      })
    }
  }

  // Today and the coming week, showcasing times, tags, subtasks, recurrence and reminders.
  const sub = (...titles) => titles.map((t, i) => ({ id: uid(), title: t, done: i === 0 }))
  const upcoming = [
    { d: 0, title: 'Finalize Q4 roadmap', category: 'Work', priority: 'high', description: 'Share the draft with the team before the 3pm sync.', dueTime: '14:30', tags: ['planning', 'q4'], reminder: 60, subtasks: sub('Collect team input', 'Draft milestones', 'Review budget', 'Send to leads'), done: true },
    { d: 0, title: 'Morning run — 5 km', category: 'Health', priority: 'medium', dueTime: '07:00', tags: ['habit'], recurrence: 'daily', done: true },
    { d: 0, title: 'Review pull requests', category: 'Work', priority: 'medium', dueTime: '11:00', tags: ['code-review'], recurrence: 'weekdays', reminder: 15 },
    { d: 0, title: 'Read 30 pages', category: 'Learning', priority: 'low', tags: ['habit', 'reading'], recurrence: 'daily' },
    { d: 0, title: 'Call mom', category: 'Personal', priority: 'high', dueTime: '19:00', tags: ['family'], recurrence: 'weekly', reminder: 15 },
    { d: 1, title: 'Prepare sprint demo', category: 'Work', priority: 'high', description: 'Record a backup video in case the live demo fails.', dueTime: '10:00', tags: ['sprint'], reminder: 1440, subtasks: sub('Outline the flow', 'Seed demo data', 'Record backup video') },
    { d: 1, title: 'Buy groceries', category: 'Errands', priority: 'medium', tags: ['home'], subtasks: sub('Oat milk', 'Spinach', 'Coffee beans', 'Eggs') },
    { d: 2, title: 'Yoga session', category: 'Health', priority: 'low', dueTime: '18:30', tags: ['habit'], recurrence: 'weekly' },
    { d: 3, title: 'Renew car insurance', category: 'Errands', priority: 'high', tags: ['admin', 'finance'], reminder: 1440 },
    { d: 4, title: 'Plan weekend trip', category: 'Personal', priority: 'low', tags: ['travel'] },
    { d: 6, title: 'Finish TypeScript course module', category: 'Learning', priority: 'medium', tags: ['typescript'], subtasks: sub('Generics', 'Utility types', 'Quiz') },
    { d: 9, title: 'Pay rent', category: 'Errands', priority: 'high', tags: ['finance'], recurrence: 'monthly', reminder: 1440 },
    { d: null, title: 'Research standing desks', category: 'Personal', priority: 'low', tags: ['home'] },
    { d: null, title: 'Write a blog post about the redesign', category: 'Work', priority: 'medium', tags: ['writing'] },
  ]
  upcoming.forEach(({ d, done = false, ...t }) => {
    tasks.push({
      id: uid(),
      description: '',
      dueTime: '',
      tags: [],
      subtasks: [],
      recurrence: null,
      reminder: null,
      ...t,
      dueDate: d === null ? '' : toKey(addDays(today, d)),
      completed: done,
      completedAt: done ? `${toKey(today)}T08:30:00` : null,
      createdAt: new Date().toISOString(),
    })
  })

  // Moods for the past ~26 weeks, trending slightly upward.
  const moods = {}
  for (let i = 182; i >= 1; i--) {
    if (rand() < 0.12) continue // some missed days
    const base = 3 + (182 - i) / 182
    const value = Math.max(1, Math.min(5, Math.round(base + (rand() - 0.5) * 2.6)))
    moods[toKey(addDays(today, -i))] = { value, note: '' }
  }

  // Journal entries on recent days.
  const journal = [1, 2, 4, 5, 8, 11, 15].map((offset, i) => {
    const day = addDays(today, -offset)
    const key = toKey(day)
    const src = JOURNAL_POOL[i % JOURNAL_POOL.length]
    return {
      id: uid(),
      date: key,
      ...src,
      mood: moods[key]?.value ?? 4,
      createdAt: day.toISOString(),
      updatedAt: day.toISOString(),
    }
  })

  return { tasks, journal, moods }
}

/** What a brand-new account starts with: a clean slate plus a few onboarding tasks. */
export function createStarterData() {
  const today = toKey(new Date())
  const now = new Date().toISOString()
  const task = (title, extra = {}) => ({
    id: uid(),
    title,
    description: '',
    category: 'Personal',
    priority: 'medium',
    dueDate: today,
    dueTime: '',
    tags: ['getting-started'],
    subtasks: [],
    recurrence: null,
    reminder: null,
    completed: false,
    completedAt: null,
    createdAt: now,
    ...extra,
  })
  return {
    tasks: [
      task('Welcome to DayFlow — tick this off to complete it', { priority: 'high' }),
      task('Log how you feel today on the Mood page', {
        subtasks: [
          { id: uid(), title: 'Open Mood Tracker', done: false },
          { id: uid(), title: 'Pick an emoji', done: false },
        ],
      }),
      task('Write your first journal entry', { priority: 'low', description: 'A few lines about your day is plenty.' }),
    ],
    journal: [],
    moods: {},
  }
}
