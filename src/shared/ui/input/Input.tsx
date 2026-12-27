import type { InputHTMLAttributes } from 'react'

import type { InputSize } from './inputClasses'
import { inputClasses } from './inputClasses'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  uiSize?: InputSize
  invalid?: boolean
  fullWidth?: boolean
}

export function Input({ invalid, fullWidth, className, uiSize = 'md', ...rest }: Props) {
  const rootClass = inputClasses({ size: uiSize, invalid, fullWidth, className })
  return <input {...rest} aria-invalid={invalid || rest['aria-invalid']} className={rootClass} />
}
