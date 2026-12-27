import { cx } from '@/shared/lib/cx'
import type { ThemeMode } from '@/shared/lib/theme'
import { useTheme } from '@/shared/lib/theme'

const modes: Array<{ mode: ThemeMode; label: string }> = [
  { mode: 'system', label: 'System' },
  { mode: 'light', label: 'Light' },
  { mode: 'dark', label: 'Dark' },
]

const group = 'inline-flex gap-1 rounded-md border border-border bg-card p-1 shadow-sm'
const option = 'rounded-sm px-3 py-1.5 text-sm transition'

export function ThemeSwitch() {
  const { mode, setMode } = useTheme()

  return (
    <div className={group}>
      {modes.map(({ mode: value, label }) => {
        const active = value === mode
        const optionClass = cx(
          option,
          active ? 'bg-primary text-primary-fg' : 'text-card-fg hover:bg-border/70',
        )
        return (
          <button
            key={value}
            type="button"
            onClick={() => setMode(value)}
            className={optionClass}
            aria-pressed={active}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
