import { useMemo, useState } from 'react'
import { Hash, X } from 'lucide-react'
import { cleanTag } from '@/utils/tasks'

/** Chip-style tag editor. Enter, comma or Tab adds; Backspace on empty removes the last tag. */
export function TagInput({ value, onChange, suggestions = [], id }) {
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)

  const add = (raw) => {
    const tag = cleanTag(raw)
    if (tag && !value.includes(tag)) onChange([...value, tag])
    setText('')
  }

  const matches = useMemo(() => {
    const q = cleanTag(text)
    return suggestions.filter((s) => !value.includes(s) && (!q || s.includes(q))).slice(0, 6)
  }, [suggestions, value, text])

  const onKeyDown = (e) => {
    if ((e.key === 'Enter' || e.key === ',' || (e.key === 'Tab' && text)) && text.trim()) {
      e.preventDefault()
      add(text)
    } else if (e.key === 'Enter') {
      e.preventDefault() // never submit the form from the tag field
    } else if (e.key === 'Backspace' && !text && value.length) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div className="relative">
      <div className="field flex min-h-[42px] flex-wrap items-center gap-1.5 py-1.5" onClick={() => document.getElementById(id)?.focus()}>
        {value.map((tag) => (
          <span key={tag} className="flex items-center gap-0.5 rounded-md bg-brand-500/10 py-0.5 pl-2 pr-1 text-xs font-medium text-brand-700 dark:text-brand-300">
            #{tag}
            <button type="button" onClick={() => onChange(value.filter((t) => t !== tag))} className="rounded p-0.5 hover:bg-brand-500/15" aria-label={`Remove tag ${tag}`}>
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false)
            if (text.trim()) add(text)
          }}
          placeholder={value.length ? '' : 'Add tags…'}
          className="min-w-[80px] flex-1 bg-transparent py-0.5 text-sm focus:outline-none"
        />
      </div>
      {focused && matches.length > 0 && (
        <div className="card absolute left-0 right-0 top-full z-10 mt-1 p-1 shadow-lift">
          {matches.map((s) => (
            <button
              key={s}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault() // keep focus in the input
                add(s)
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-white/5"
            >
              <Hash className="h-3.5 w-3.5 text-slate-400" />
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
