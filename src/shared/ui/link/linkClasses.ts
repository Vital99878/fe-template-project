import { cx } from '@/shared/lib/cx'

const base = cx(
  'inline-flex items-center gap-1 rounded-sm transition',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
)

const variants = {
  default: 'text-primary hover:opacity-90',
  muted: 'text-muted hover:text-fg',
  danger: 'text-danger hover:opacity-90',
}

const sizes = {
  sm: 'text-sm',
  md: 'text-sm',
}

const underlines = {
  hover: 'no-underline hover:underline underline-offset-4',
  always: 'underline underline-offset-4',
  never: 'no-underline',
}

export type LinkVariant = keyof typeof variants
export type LinkSize = keyof typeof sizes
export type LinkUnderline = keyof typeof underlines

type Opts = {
  variant?: LinkVariant
  size?: LinkSize
  underline?: LinkUnderline
  className?: string
}

export function linkClasses({
  variant = 'default',
  size = 'md',
  underline = 'hover',
  className,
}: Opts = {}) {
  return cx(base, variants[variant], sizes[size], underlines[underline], className)
}
