import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, Moon, Plus, Search, Sun } from 'lucide-react'
import { useTheme } from '@/context/ThemeContext'
import { Button } from '@/components/ui'
import { formatLong } from '@/utils/date'
import { NotificationBell } from './NotificationBell'
import { UserMenu } from './UserMenu'

export function Topbar({ onOpenMenu, onQuickAdd }) {
  const { resolved, toggle } = useTheme()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)

  // "/" focuses search, like most productivity apps.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const submit = (e) => {
    e.preventDefault()
    navigate(query.trim() ? `/tasks?q=${encodeURIComponent(query.trim())}` : '/tasks')
    inputRef.current?.blur()
  }

  return (
    <header className="pt-safe sticky top-0 z-30 border-b border-slate-200/70 bg-slate-50/80 backdrop-blur-xl dark:border-white/[.06] dark:bg-ink-950/75">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button onClick={onOpenMenu} className="muted -ml-1 rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-white/5 lg:hidden" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>

        <form onSubmit={submit} className="relative hidden max-w-md flex-1 sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks…"
            className="h-10 w-full rounded-xl border border-transparent bg-white pl-9 pr-10 text-sm shadow-sm ring-1 ring-slate-200/70 transition placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40 dark:bg-ink-900 dark:ring-white/[.06]"
          />
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-slate-200 px-1.5 text-[10px] font-medium text-slate-400 dark:border-white/10">
            /
          </kbd>
        </form>

        <p className="muted hidden text-sm xl:block">{formatLong(new Date())}</p>

        <div className="ml-auto flex items-center gap-2">
          <Button onClick={onQuickAdd} icon={Plus} size="md" className="hidden sm:inline-flex">
            New task
          </Button>
          <Button onClick={onQuickAdd} icon={Plus} size="icon" className="sm:hidden" aria-label="New task" />

          <NotificationBell />

          <button
            onClick={toggle}
            className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5"
            aria-label="Toggle theme"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={resolved}
                initial={{ y: -20, opacity: 0, rotate: -90 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                exit={{ y: 20, opacity: 0, rotate: 90 }}
                transition={{ duration: 0.2 }}
              >
                {resolved === 'dark' ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
              </motion.span>
            </AnimatePresence>
          </button>

          <UserMenu />
        </div>
      </div>
    </header>
  )
}
