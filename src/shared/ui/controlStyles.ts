import { cx } from '@/shared/lib/cx'

export const controlBase = cx(
  'block rounded-md border bg-card text-card-fg shadow-sm transition placeholder:text-muted',
  'aria-invalid:border-danger disabled:pointer-events-none disabled:opacity-80',
)

export const controlBorder = {
  normal: 'border-border',
  invalid: 'border-danger',
}
