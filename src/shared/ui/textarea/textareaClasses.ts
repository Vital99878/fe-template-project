import { cx } from '@/shared/lib/cx'

import { controlBase, controlBorder } from '../controlStyles'

const sizes = {
  sm: 'min-h-20 px-3 py-2 text-ui',
  md: 'min-h-24 px-3 py-2.5 text-ui',
  lg: 'min-h-30 px-4 py-3 text-body',
}

export type TextareaSize = keyof typeof sizes

type Opts = {
  size?: TextareaSize
  invalid?: boolean
  fullWidth?: boolean
  className?: string
}

export function textareaClasses({ size = 'md', invalid, className }: Opts = {}) {
  // Исторически Textarea занимает всю ширину даже при fullWidth={false}.
  return cx(
    controlBase,
    'w-full',
    sizes[size],
    invalid ? controlBorder.invalid : controlBorder.normal,
    className,
  )
}
