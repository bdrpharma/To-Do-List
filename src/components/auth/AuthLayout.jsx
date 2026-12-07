import { motion } from 'framer-motion'
import { BookOpen, CheckCircle2, Moon, ShieldAlert, Smile, Sun, TrendingUp } from 'lucide-react'
import { Logo } from '@/components/layout/Logo'
import { ProgressRing } from '@/components/ui'
import { useTheme } from '@/context/ThemeContext'

const FEATURES = [
  { icon: CheckCircle2, title: 'Tasks that keep up', text: 'Priorities, deadlines, reminders and recurring routines.' },
  { icon: BookOpen, title: 'A private journal', text: 'Daily prompts, moods and tags for every entry.' },
  { icon: TrendingUp, title: 'Insights over time', text: 'See how your mood and productivity move together.' },
]

function PreviewCard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, rotate: -2 }}
      animate={{ opacity: 1, y: 0, rotate: -2 }}
      transition={{ delay: 0.3, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="relative rounded-2xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-xl"
    >
      <div className="flex items-center gap-4">
        <ProgressRing value={0.6} size={72} stroke={7}>
          <span className="text-sm font-bold text-white">3/5</span>
        </ProgressRing>
        <div>
          <p className="text-sm font-semibold text-white">Today’s focus</p>
          <p className="text-xs text-white/70">2 tasks left · you’re on a 6-day streak</p>
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {['Finalize Q4 roadmap', 'Morning run — 5 km', 'Call mom'].map((t, i) => (
          <li key={t} className="flex items-center gap-2.5 rounded-lg bg-white/10 px-3 py-2 text-sm text-white">
            <span className={`grid h-4 w-4 place-items-center rounded-full border-2 ${i < 2 ? 'border-white bg-white' : 'border-white/60'}`}>
              {i < 2 && <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />}
            </span>
            <span className={i < 2 ? 'text-white/60 line-through' : ''}>{t}</span>
          </li>
        ))}
      </ul>
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.8 }}
        className="absolute -bottom-6 -right-6 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-xl"
      >
        <Smile className="h-4 w-4 text-brand-600" /> Feeling great today 😄
      </motion.div>
    </motion.div>
  )
}

/** Split-screen shell for the sign-in, sign-up and password pages. */
export function AuthLayout({ title, subtitle, children, footer }) {
  const { resolved, toggle } = useTheme()

  return (
    <div className="pt-safe pb-safe px-safe flex min-h-screen bg-slate-50 dark:bg-ink-950">
      {/* Brand panel */}
      <aside className="relative hidden w-[46%] max-w-[640px] flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-10 text-white lg:flex xl:p-14">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-brand-300/30 blur-3xl" />
        <div className="relative [&_.text-brand-500]:text-brand-200">
          <Logo />
        </div>

        <div className="relative">
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-md text-4xl font-bold leading-tight tracking-tight"
          >
            Plan your day. Reflect on it. Grow.
          </motion.h2>
          <ul className="mt-8 space-y-5">
            {FEATURES.map(({ icon: Icon, title: t, text }, i) => (
              <motion.li key={t} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.08 }} className="flex gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold">{t}</span>
                  <span className="block text-sm text-white/75">{text}</span>
                </span>
              </motion.li>
            ))}
          </ul>
          <div className="mt-12 max-w-sm">
            <PreviewCard />
          </div>
        </div>

        <p className="relative flex items-center gap-2 text-xs text-white/70">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          Demo sign-in: accounts and data are stored only in this browser on this device.
        </p>
      </aside>

      {/* Form panel */}
      <main className="bg-mesh relative flex flex-1 flex-col">
        <div className="flex items-center justify-between p-5 sm:p-6">
          <div className="lg:invisible">
            <Logo />
          </div>
          <button
            onClick={toggle}
            className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5"
            aria-label="Toggle theme"
          >
            {resolved === 'dark' ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
          </button>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-10 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[420px]"
          >
            <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{title}</h1>
            {subtitle && <p className="muted mt-1.5 text-sm">{subtitle}</p>}
            <div className="mt-8">{children}</div>
            {footer && <div className="muted mt-8 text-center text-sm">{footer}</div>}
          </motion.div>
        </div>
      </main>
    </div>
  )
}
