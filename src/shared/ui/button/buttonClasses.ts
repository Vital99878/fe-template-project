import { cx } from '@/shared/lib/cx'

const base = cx(
  'relative inline-flex min-w-0 max-w-full items-center justify-center gap-2 rounded-md',
  'font-label leading-none whitespace-nowrap select-none transition',
)

const variants = {
  primary: 'bg-primary text-primary-fg hover:bg-primary-hover active:bg-primary-active',
  secondary:
    'border border-border bg-secondary text-secondary-fg hover:bg-secondary-hover active:bg-secondary-active',
  ghost:
    'bg-transparent text-fg hover:bg-accent hover:text-accent-fg active:bg-accent-hover active:text-accent-fg',
  danger: 'bg-danger text-danger-fg hover:bg-danger-hover active:bg-danger-active',
}

const sizes = {
  sm: 'h-control-sm px-3 text-ui',
  md: 'h-control-md px-4 text-ui',
  lg: 'h-control-lg px-5 text-body',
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
    ? cx(variants[variant], 'pointer-events-none cursor-wait')
    : disabled
      ? 'pointer-events-none cursor-not-allowed border border-disabled-border bg-disabled text-disabled-fg'
      : cx(variants[variant], 'active:translate-y-px')

  return cx(base, sizes[size], fullWidth && 'w-full', state, className)
}
