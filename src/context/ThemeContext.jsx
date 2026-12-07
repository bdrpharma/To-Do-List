import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { useStorageScope } from '@/context/StorageScope'
import { applySystemBarsTheme } from '@/native/shell'

const ThemeContext = createContext(null)
const darkQuery = '(prefers-color-scheme: dark)'

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useLocalStorage('theme', 'system') // 'light' | 'dark' | 'system'
  const [accent, setAccent] = useLocalStorage('accent', 'violet')
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(darkQuery).matches)

  useEffect(() => {
    const mql = window.matchMedia(darkQuery)
    const onChange = (e) => setSystemDark(e.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  const resolved = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolved === 'dark')
    applySystemBarsTheme(resolved === 'dark')
  }, [resolved])

  useEffect(() => {
    document.documentElement.dataset.accent = accent
  }, [accent])

  // A signed-in user's choice also becomes the device default, so the sign-in screen
  // (and the pre-paint script in index.html) match the last look used on this device.
  const scope = useStorageScope()
  useEffect(() => {
    if (!scope) return
    try {
      localStorage.setItem('dayflow:theme', JSON.stringify(theme))
      localStorage.setItem('dayflow:accent', JSON.stringify(accent))
    } catch {
      /* storage unavailable */
    }
  }, [scope, theme, accent])

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      resolved,
      accent,
      setAccent,
      toggle: () => setTheme(resolved === 'dark' ? 'light' : 'dark'),
    }),
    [theme, setTheme, resolved, accent, setAccent],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export const useTheme = () => {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}
