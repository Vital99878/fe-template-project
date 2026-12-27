import { cx } from '@/shared/lib/cx'

const base = 'inline-flex items-center gap-1 rounded-sm transition-colors'

const variants = {
  default: 'text-link visited:text-link-visited hover:text-link-hover',
  onDark: 'text-link-on-dark hover:text-on-dark outline-on-dark',
  muted: 'text-muted hover:text-fg',
  danger: 'text-danger-text',
}

const sizes = {
  sm: 'text-ui',
  md: 'text-ui',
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
