import { cx } from '@/shared/lib/cx'

export const controlBase = cx(
  'block rounded-md border bg-field text-field-fg shadow-sm transition placeholder:text-placeholder',
  'aria-invalid:border-danger-text disabled:pointer-events-none disabled:bg-disabled disabled:text-disabled-fg disabled:border-disabled-border disabled:placeholder:text-disabled-fg',
)

export const controlBorder = {
  normal: 'border-field-border',
  invalid: 'border-danger-text',
}
