import { cx } from '@/shared/lib/cx'

const base = 'inline-block animate-spin rounded-full border border-border border-t-transparent'

const sizes = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
}

export type SpinnerSize = keyof typeof sizes

type Opts = {
  size?: SpinnerSize
  className?: string
}

export function spinnerClasses({ size = 'md', className }: Opts = {}) {
  return cx(base, sizes[size], className)
}
