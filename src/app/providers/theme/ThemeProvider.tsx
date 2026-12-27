import { useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'

import type { ThemeMode } from '@/shared/lib/theme'
import { applyTheme, readMode, saveMode, ThemeContext, useResolvedTheme } from '@/shared/lib/theme'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState(readMode)
  const resolved = useResolvedTheme(mode)

  useLayoutEffect(() => {
    applyTheme(resolved)
  }, [resolved])

  function setMode(next: ThemeMode) {
    setModeState(next)
    saveMode(next)
  }

  return (
    <ThemeContext.Provider value={{ mode, resolved, setMode }}>{children}</ThemeContext.Provider>
  )
}
