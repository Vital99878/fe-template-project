import { cx } from '@/shared/lib/cx'

const base = 'inline-block animate-spin rounded-full border border-current border-t-transparent'

const sizes = {
  sm: 'size-icon-sm',
  md: 'size-icon-md',
  lg: 'size-icon-lg',
}

export type SpinnerSize = keyof typeof sizes

type Opts = {
  size?: SpinnerSize
  className?: string
}

export function spinnerClasses({ size = 'md', className }: Opts = {}) {
  return cx(base, sizes[size], className)
}
