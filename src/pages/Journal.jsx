import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, BookOpen, Lightbulb, Plus, Save, Search, Trash2, X } from 'lucide-react'
import { PageHeader, Button, Card, Input, EmptyState, Modal } from '@/components/ui'
import { MoodPicker } from '@/components/MoodPicker'
import { useAppData } from '@/context/AppDataContext'
import { useToast } from '@/context/ToastContext'
import { JOURNAL_PROMPTS, moodOf } from '@/constants'
import { formatLong, formatShort, fromKey, todayKey } from '@/utils/date'
import { wordCount } from '@/utils/stats'
import { cn } from '@/utils/cn'

const blank = (date = todayKey()) => ({ id: null, date, title: '', content: '', mood: null, tags: [] })

export default function Journal() {
  const { journal, saveEntry, deleteEntry } = useAppData()
  const { toast } = useToast()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState(blank())
  const [tagInput, setTagInput] = useState('')
  const [showEditorMobile, setShowEditorMobile] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [dirty, setDirty] = useState(false)

  const prompt = JOURNAL_PROMPTS[new Date().getDate() % JOURNAL_PROMPTS.length]

  const entries = useMemo(() => {
    const q = search.toLowerCase()
    return [...journal]
      .filter((e) => !q || e.title.toLowerCase().includes(q) || e.content.toLowerCase().includes(q) || e.tags?.some((t) => t.includes(q)))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  }, [journal, search])

  // Open an entry (or a blank one for a date) from the URL: ?entry=<id> or ?date=YYYY-MM-DD
  useEffect(() => {
    const id = params.get('entry')
    const date = params.get('date')
    if (id) {
      const found = journal.find((e) => e.id === id)
      if (found) {
        setDraft({ ...found, tags: found.tags ?? [] })
        setShowEditorMobile(true)
      }
    } else if (date) {
      const existing = journal.find((e) => e.date === date)
      setDraft(existing ? { ...existing } : blank(date))
      setShowEditorMobile(true)
    }
    setDirty(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  const update = (patch) => {
    setDraft((d) => ({ ...d, ...patch }))
    setDirty(true)
  }

  const open = (entry) => {
    setParams(entry ? { entry: entry.id } : {}, { replace: true })
    setDraft(entry ? { ...entry, tags: entry.tags ?? [] } : blank())
    setShowEditorMobile(true)
    setDirty(false)
  }

  const save = () => {
    if (!draft.content.trim() && !draft.title.trim()) return
    const saved = saveEntry({ ...draft, title: draft.title.trim() || 'Untitled entry', id: draft.id ?? undefined })
    setDraft({ ...saved, title: saved.title || 'Untitled entry' })
    setParams({ entry: saved.id }, { replace: true })
    setDirty(false)
    toast(draft.id ? 'Entry updated' : 'Entry saved')
  }

  const remove = () => {
    deleteEntry(draft.id)
    setConfirmDelete(false)
    setParams({}, { replace: true })
    setDraft(blank())
    setShowEditorMobile(false)
    toast('Entry deleted', 'info')
  }

  const addTag = (e) => {
    e.preventDefault()
    const t = tagInput.trim().toLowerCase().replace(/^#/, '')
    if (t && !draft.tags.includes(t)) update({ tags: [...draft.tags, t] })
    setTagInput('')
  }

  // Ctrl/Cmd + S saves.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        save()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const words = wordCount(draft.content)

  return (
    <div>
      <PageHeader
        title="Journal"
        description="A quiet place for your thoughts."
        actions={
          <Button icon={Plus} onClick={() => open(null)}>
            New entry
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* Entry list */}
        <Card className={cn('flex flex-col lg:max-h-[calc(100vh-200px)]', showEditorMobile && 'hidden lg:flex')}>
          <div className="border-b border-slate-100 p-4 dark:border-white/5">
            <Input icon={Search} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search entries…" />
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {entries.length ? (
              <ul className="space-y-1">
                {entries.map((e) => {
                  const m = e.mood && moodOf(e.mood)
                  const active = draft.id === e.id
                  return (
                    <li key={e.id}>
                      <button
                        onClick={() => open(e)}
                        className={cn(
                          'relative w-full rounded-xl p-3 text-left transition-colors',
                          active ? 'bg-brand-500/10' : 'hover:bg-slate-50 dark:hover:bg-white/[.03]',
                        )}
                      >
                        {active && <motion.span layoutId="journal-active" className="absolute inset-y-3 left-0 w-1 rounded-full bg-brand-500" />}
                        <div className="flex items-center justify-between gap-2">
                          <span className="muted text-xs">{formatShort(fromKey(e.date))}</span>
                          {m && (
                            <span className="text-sm" title={m.label}>
                              {m.emoji}
                            </span>
                          )}
                        </div>
                        <p className={cn('mt-1 truncate text-sm font-semibold', active && 'text-brand-700 dark:text-brand-300')}>{e.title}</p>
                        <p className="muted mt-0.5 line-clamp-2 text-xs">{e.content}</p>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyState icon={BookOpen} title={search ? 'No matches' : 'No entries yet'} description={search ? 'Try another word.' : 'Start writing your first entry.'} />
            )}
          </div>
        </Card>

        {/* Editor */}
        <Card className={cn('flex min-h-[560px] flex-col', !showEditorMobile && 'hidden lg:flex')}>
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3 dark:border-white/5">
            <div className="flex items-center gap-2">
              <button onClick={() => setShowEditorMobile(false)} className="muted -ml-2 rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-white/5 lg:hidden" aria-label="Back to entries">
                <ArrowLeft className="h-4 w-4" />
              </button>
              <input
                type="date"
                value={draft.date}
                onChange={(e) => update({ date: e.target.value || todayKey() })}
                className="rounded-lg bg-transparent px-1 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100 focus:outline-none dark:text-slate-300 dark:hover:bg-white/5"
                aria-label="Entry date"
              />
              <AnimatePresence>
                {dirty && (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-xs text-amber-600 dark:text-amber-400">
                    • Unsaved
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <div className="flex items-center gap-1.5">
              {draft.id && (
                <Button variant="ghost" size="icon-sm" onClick={() => setConfirmDelete(true)} aria-label="Delete entry">
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
              <Button size="sm" icon={Save} onClick={save} disabled={!draft.content.trim() && !draft.title.trim()}>
                Save
              </Button>
            </div>
          </div>

          <div className="flex flex-1 flex-col px-5 py-5 sm:px-8">
            <p className="muted text-xs">{formatLong(fromKey(draft.date))}</p>
            <input
              value={draft.title}
              onChange={(e) => update({ title: e.target.value })}
              placeholder="Give today a title…"
              className="mt-1 w-full bg-transparent text-2xl font-bold tracking-tight placeholder:text-slate-300 focus:outline-none dark:placeholder:text-slate-600"
            />

            {!draft.content && (
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-brand-500/[.06] p-3 text-sm text-brand-800 dark:text-brand-200">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <span className="font-semibold">Prompt: </span>
                  {prompt}
                </span>
              </div>
            )}

            <textarea
              value={draft.content}
              onChange={(e) => update({ content: e.target.value })}
              placeholder="Start writing…"
              className="mt-4 min-h-[240px] w-full flex-1 resize-none bg-transparent text-[15px] leading-7 text-slate-700 placeholder:text-slate-400 focus:outline-none dark:text-slate-200"
            />

            <div className="mt-6 space-y-5 border-t border-slate-100 pt-5 dark:border-white/5">
              <div>
                <p className="label">How did this day feel?</p>
                <MoodPicker value={draft.mood} onChange={(v) => update({ mood: v })} />
              </div>
              <div>
                <p className="label">Tags</p>
                <div className="flex flex-wrap items-center gap-2">
                  {draft.tags.map((t) => (
                    <span key={t} className="flex items-center gap-1 rounded-lg bg-slate-100 py-1 pl-2.5 pr-1 text-xs font-medium dark:bg-white/5">
                      #{t}
                      <button onClick={() => update({ tags: draft.tags.filter((x) => x !== t) })} className="rounded p-0.5 hover:bg-slate-200 dark:hover:bg-white/10" aria-label={`Remove tag ${t}`}>
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  <form onSubmit={addTag}>
                    <input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      placeholder="+ add tag"
                      className="w-24 rounded-lg bg-transparent px-2 py-1 text-xs focus:bg-slate-100 focus:outline-none dark:focus:bg-white/5"
                    />
                  </form>
                </div>
              </div>
              <p className="muted text-xs tabular-nums">
                {words} word{words === 1 ? '' : 's'} · ~{Math.max(1, Math.round(words / 200))} min read · Ctrl+S to save
              </p>
            </div>
          </div>
        </Card>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete this entry?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove}>
              Delete
            </Button>
          </>
        }
      >
        <p className="muted text-sm">“{draft.title || 'Untitled entry'}” will be permanently removed. This can’t be undone.</p>
      </Modal>
    </div>
  )
}
