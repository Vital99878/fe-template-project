import { cloneElement, useId } from 'react'
import type { ReactElement, ReactNode } from 'react'

import { cx } from '@/shared/lib/cx'

type Props = {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  required?: boolean
  children: ReactElement<ControlProps>
  className?: string
}
type ControlProps = {
  id?: string
  required?: boolean
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

export function Field({ label, hint, error, required, children, className }: Props) {
  const childProps = children.props

  const generatedId = useId()
  const id = childProps.id ?? `field-${generatedId}`
  const isRequired = required ?? childProps.required
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined

  const describedBy =
    [childProps['aria-describedby'], hintId, errorId].filter(Boolean).join(' ') || undefined

  const control = cloneElement(children, {
    id,
    ...(error ? { 'aria-invalid': true } : {}),
    'aria-describedby': describedBy,
    required: isRequired,
  })

  return (
    <div className={cx('space-y-1', className)}>
      {label ? (
        <label htmlFor={id} className="text-ui font-label">
          {label}
          {isRequired ? (
            <span aria-hidden="true" className="text-danger-text ml-1">
              *
            </span>
          ) : null}
        </label>
      ) : null}

      {control}

      {hint ? (
        <div id={hintId} className="text-muted text-caption">
          {hint}
        </div>
      ) : null}

      {error ? (
        <div id={errorId} className="text-danger-text text-caption">
          {error}
        </div>
      ) : null}
    </div>
  )
}
