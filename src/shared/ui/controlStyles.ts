import { cx } from '@/shared/lib/cx'

export const controlBase = cx(
  'block rounded-md border bg-card text-fg shadow-sm transition placeholder:text-muted',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
  'disabled:pointer-events-none disabled:opacity-60',
)

export const controlBorder = {
  normal: 'border-border focus-visible:ring-border/60',
  invalid: 'border-danger focus-visible:ring-danger/40',
}
