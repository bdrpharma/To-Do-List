import { useEffect, useState } from 'react'
import { useStorageScope } from '@/context/StorageScope'

const identity = (v) => v

/**
 * useState that persists to localStorage.
 * - Inside a signed-in user's <StorageScope>, the key is `dayflow:u:<userId>:<key>`, so every
 *   user's data is kept separately; outside it, `dayflow:<key>` (device-level).
 * - `parse` migrates/normalizes stored values on read (e.g. older data shapes).
 * - Stays in sync across browser tabs via the `storage` event.
 */
export function useLocalStorage(key, initialValue, { parse = identity } = {}) {
  const scope = useStorageScope()
  const storageKey = scope ? `dayflow:u:${scope}:${key}` : `dayflow:${key}`
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw !== null) return parse(JSON.parse(raw))
    } catch {
      /* corrupt or unavailable: fall through to the initial value */
    }
    return parse(typeof initialValue === 'function' ? initialValue() : initialValue)
  })

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(value))
    } catch {
      /* storage full or unavailable */
    }
  }, [storageKey, value])

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== storageKey || e.newValue === null) return
      try {
        setValue(parse(JSON.parse(e.newValue)))
      } catch {
        /* ignore malformed writes from elsewhere */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
    // `parse` is expected to be a stable module-level function.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey])

  return [value, setValue]
}
