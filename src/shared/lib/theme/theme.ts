import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react'

export type ResolvedTheme = 'light' | 'dark'
export type ThemeMode = ResolvedTheme | 'system'

type ThemeContextValue = {
  mode: ThemeMode
  resolved: ResolvedTheme
  setMode: (mode: ThemeMode) => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme must be used within ThemeProvider')
  return value
}

// До старта React те же правила применяет скрипт в index.html.
const storageKey = 'theme:mode'
const darkQuery = '(prefers-color-scheme: dark)'

export function readMode(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(storageKey)
    return saved === 'light' || saved === 'dark' ? saved : 'system'
  } catch {
    return 'system'
  }
}

export function saveMode(mode: ThemeMode) {
  try {
    window.localStorage.setItem(storageKey, mode)
  } catch {
    // Выбор остаётся в состоянии провайдера до перезагрузки.
  }
}

export function useResolvedTheme(mode: ThemeMode): ResolvedTheme {
  const media = useMemo(() => {
    if (mode === 'system' && typeof window.matchMedia === 'function') {
      return window.matchMedia(darkQuery)
    }
    return undefined
  }, [mode])

  const subscribe = useCallback(
    (notify: () => void) => {
      media?.addEventListener('change', notify)
      return () => media?.removeEventListener('change', notify)
    },
    [media],
  )

  const dark = useSyncExternalStore(subscribe, () => media?.matches ?? false)
  return mode === 'system' ? (dark ? 'dark' : 'light') : mode
}

export function applyTheme(theme: ResolvedTheme) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.dataset.theme = theme
}
