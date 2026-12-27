import { cx } from '@/shared/lib/cx'

import { controlBase, controlBorder } from '../controlStyles'

const sizes = {
  sm: 'h-control-sm px-3 text-ui',
  md: 'h-control-md px-3 text-ui',
  lg: 'h-control-lg px-4 text-body',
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
