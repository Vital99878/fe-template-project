import { cx } from '@/shared/lib/cx'

import { controlBase, controlBorder } from '../controlStyles'

const sizes = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-3 text-sm',
  lg: 'h-12 px-4 text-base',
}

export type InputSize = keyof typeof sizes

type Opts = {
  size?: InputSize
  invalid?: boolean
  fullWidth?: boolean
  className?: string
}

export function inputClasses({ size = 'md', invalid, fullWidth, className }: Opts = {}) {
  return cx(
    controlBase,
    sizes[size],
    fullWidth && 'w-full',
    invalid ? controlBorder.invalid : controlBorder.normal,
    className,
  )
}
