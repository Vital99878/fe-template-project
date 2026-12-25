import { cx } from '@/shared/lib/cx'

const base = cx(
  'relative inline-flex min-w-0 max-w-full items-center justify-center gap-2 rounded-md',
  'font-medium leading-none whitespace-nowrap select-none transition',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
)

const variants = {
  primary: 'bg-primary text-primary-fg hover:opacity-90',
  secondary: 'border border-border bg-card text-fg hover:bg-border/30',
  ghost: 'bg-transparent text-fg hover:bg-border/30',
  danger: 'bg-danger text-danger-fg hover:opacity-90',
}

const sizes = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
}

export type ButtonVariant = keyof typeof variants
export type ButtonSize = keyof typeof sizes

type Opts = {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  loading?: boolean
  disabled?: boolean
  className?: string
}

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth,
  loading,
  disabled,
  className,
}: Opts = {}) {
  const state = loading
    ? 'pointer-events-none cursor-wait opacity-60'
    : disabled
      ? 'pointer-events-none cursor-not-allowed opacity-60'
      : 'active:translate-y-px'

  return cx(base, variants[variant], sizes[size], fullWidth && 'w-full', state, className)
}
