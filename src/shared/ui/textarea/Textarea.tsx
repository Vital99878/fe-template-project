import type { TextareaHTMLAttributes } from 'react'

import type { TextareaSize } from './textareaClasses'
import { textareaClasses } from './textareaClasses'

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  uiSize?: TextareaSize
  invalid?: boolean
  fullWidth?: boolean
}

export function Textarea({ uiSize = 'md', invalid, fullWidth = true, className, ...rest }: Props) {
  const rootClass = textareaClasses({ size: uiSize, invalid, fullWidth, className })
  return <textarea {...rest} aria-invalid={invalid || rest['aria-invalid']} className={rootClass} />
}
