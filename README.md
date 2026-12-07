# DayFlow

A modern To-Do + Journal app: plan tasks, write daily reflections, track your mood and see patterns over time.

Built with **React 18**, **Vite 5**, **Tailwind CSS 3**, **React Router 6**, **Framer Motion 11** and **Lucide** icons. All data lives in the browser (`localStorage`); there is no backend. Each person signs in to their own **local account**, and each account's data is kept separate.

## Getting started

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve the production build
```

### Android app

DayFlow also builds as a native Android app (Capacitor, package `com.dayflow.app`):

```bash
npm run android:sync    # build the web app and copy it into android/
npm run android:open    # open in Android Studio
npm run android:debug   # build android/app/build/outputs/apk/debug/app-debug.apk
```

Setup, release signing, and the Android-specific behaviour (share-sheet export, scheduled reminder notifications, back button, status bar) are described in **[docs/ANDROID.md](docs/ANDROID.md)**.

## Accounts and sign-in

Open the app and either **create an account** or sign in to the demo account:

| Email | Password |
|---|---|
| `demo@dayflow.com` | `DayFlow@123` |

- The demo account comes with realistic sample data: about 100 days of tasks, 26 weeks of moods and some journal entries.
- New accounts start nearly empty, with three onboarding tasks.
- Every account's tasks, journal, moods and settings are stored under its own user ID.
- Forgot password works too: the reset code appears in a "Demo inbox" on screen.
- Accounts live **only in the browser on that device**. Friends using DayFlow on their own devices each create their own accounts there.
- Use **Settings → Data** to export or import a backup, restore the demo data or clear everything.

> ⚠️ **Demo-only authentication.** There is no server. Passwords are hashed, but anyone with access to the device's browser storage can read or change every local account's data. Reset codes are shown on screen, emails aren't verified, nothing syncs, and clearing site data deletes the accounts. Don't store sensitive data and don't reuse a real password. Details, architecture and the Supabase migration path: **[docs/AUTH.md](docs/AUTH.md)**.

## Features

| Page | What it does |
|---|---|
| **Dashboard** | Greeting, daily-goal progress ring, KPI cards, today's tasks (with overdue), mood check-in and week strip, 7-day completion chart, upcoming tasks, recent journal entries |
| **Tasks** | Create/edit/delete/complete with Undo; priorities, categories, tags, deadlines with optional time, recurring tasks (daily, weekdays, weekly, bi-weekly, monthly), reminders, subtasks with progress. Today / Upcoming / Overdue / No date / Completed / All tabs, search (text, `#tag`, subtasks), category/priority/tag/recurring filters, grouping, sorting with direction, bulk select (complete, reschedule, delete), progress summary, `.ics` export. View settings persist. |
| **Calendar** | Month grid with tasks, moods and journal markers. Drag a task to another day to reschedule (with Undo); weekly, bi-weekly and monthly repeats show as projected chips (daily and weekday repeats are listed in the day panel). Side panel for the selected day and `.ics` export. |
| **Notifications** | Bell with an unread badge and a persistent notification list. Reminders fire at the chosen time (date-only tasks use 9:00 AM); timed tasks get an "overdue" alert; daily summary. Optional desktop notifications in Settings. Clicking a notification opens the task. |
| **Sign-in** | Login, sign-up, forgot/reset password, "keep me signed in", protected routes, user menu with profile, per-user data |
| **Journal** | Searchable entry list plus an editor with title, daily prompt, mood, tags, word count and unsaved-changes indicator (`Ctrl/Cmd+S` saves) |
| **Mood Tracker** | Large check-in with a note, 30-day average, streak and best weekday, a 26-week heatmap, a trend chart and a distribution donut |
| **Analytics** | 7/30/90-day range: tasks completed and completion rate, mood and journal KPIs with period-over-period change, daily trend, by-weekday, by-category, priority mix, and auto-generated insights |
| **Settings** | Account (name, email, password, sign out, delete account), daily goal, light/dark/system theme, 5 accent colors, week-start preference, export/import/reset/clear data |

Other details: a collapsible desktop sidebar and mobile drawer, toasts, page and list animations, route-level code splitting, and a no-flash theme script in `index.html`.

## Project structure

```
src/
├── App.jsx                  # providers + routes (pages lazy-loaded)
├── main.jsx
├── index.css                # Tailwind layers, accent + chart CSS variables, .card/.field
├── auth/                    # local auth client (swap point for Supabase), crypto, storage keys, validation
├── components/
│   ├── auth/                # AuthLayout, form controls, UserAvatar, AccountSettings
│   ├── routing/             # ProtectedRoute, PublicOnlyRoute
│   ├── layout/              # AppLayout, Sidebar, Topbar, UserMenu, Logo
│   ├── ui/                  # Button, Card, Badge, Modal, Fields, Checkbox, Toggle,
│   │                        # Segmented, ProgressRing, PageHeader, EmptyState, StatCard, Skeleton
│   ├── charts/              # BarChart, AreaChart, DonutChart, MoodHeatmap, Tooltip (dependency-free SVG/HTML)
│   ├── tasks/               # TaskItem, TaskFormModal
│   └── MoodPicker.jsx
├── context/                 # AuthContext, StorageScope, ThemeContext, AppDataContext (tasks/journal/moods/profile), ToastContext
├── hooks/                   # useLocalStorage, useElementWidth
├── pages/                   # auth/ (Login, Signup, ForgotPassword, ResetPassword), Dashboard, Tasks, Calendar, Journal, Mood, Analytics, Settings, NotFound
├── constants/               # nav items, moods, priorities, categories, accents, prompts
├── data/seed.js             # deterministic demo data
└── utils/                   # dates, stats, cn, id
```

`@/` is aliased to `src/` (see `vite.config.js`).

## Theming

- **Dark mode** uses Tailwind's `class` strategy. `ThemeContext` toggles `html.dark` and follows the OS setting when the theme is *System*.
- **Accent colors** are CSS variables (`--brand-50` … `--brand-900`) switched by `html[data-accent]`. Use them with Tailwind's `brand-*` color names, e.g. `bg-brand-500/10`. To add an accent, add a `[data-accent='name']` block in `index.css` and an entry in `ACCENTS`.
- **Chart colors** are role variables (`--mood-1..5`, `--series-1..3`) with separate light and dark values. Mood uses a diverging red → gray → blue scale, and each mood also carries an emoji and label so color is never the only cue.

## Keyboard and recurrence

Keyboard: `N` new task · `/` search · `Ctrl/Cmd+Enter` save a task · `Esc` close dialogs.

### How recurring tasks work

A recurring task exists as one open occurrence at a time. Completing it creates the next occurrence from its due date (`src/utils/tasks.js → nextDueDate`). Missed occurrences roll forward so the next one is never in the past, and monthly repeats clamp to the month's length (Jan 31 → Feb 28). Reopening a completed occurrence removes the next one again if it hasn't been touched.

## Data model

```js
task    { id, title, description, category, priority: 'low'|'medium'|'high',
          dueDate: 'YYYY-MM-DD' | '', dueTime: 'HH:MM' | '', tags: string[],
          subtasks: [{ id, title, done }], recurrence: null|'daily'|'weekdays'|'weekly'|'biweekly'|'monthly',
          reminder: null | minutesBefore, completed, completedAt, createdAt, seriesId?, nextId? }
entry   { id, date: 'YYYY-MM-DD', title, content, mood: 1-5|null, tags: [], createdAt, updatedAt }
moods   { 'YYYY-MM-DD': { value: 1-5, note } }
profile { name, dailyGoal, weekStartsOn: 0|1 }
```

Each user's data is stored in `localStorage` under `dayflow:u:<userId>:<key>`; accounts and sessions are stored under `dayflow:auth:*` (see [docs/AUTH.md](docs/AUTH.md)). To move to a real backend, swap the `useLocalStorage` calls in `AppDataContext` for API calls; the pages only use the context's actions.
