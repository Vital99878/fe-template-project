// Button.tsx
import type { ButtonHTMLAttributes, ReactNode } from 'react'

import { cx } from '@/shared/lib/cx'
import { Spinner } from '@/shared/ui/spinner'

import type { ButtonSize, ButtonVariant } from './buttonClasses'
import { buttonClasses } from './buttonClasses'

const content = 'inline-flex max-w-full min-w-0 items-center justify-center gap-2'
const label = 'min-w-0 truncate'
const loader = 'absolute inset-0 flex items-center justify-center'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  isLoading?: boolean
  /** можно переопределить иконку лоадера */
  loadingIcon?: ReactNode
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  type?: ButtonHTMLAttributes<HTMLButtonElement>['type']
}

export function Button({
  variant,
  size,
  fullWidth,
  isLoading,
  loadingIcon,
  disabled,
  leftIcon,
  rightIcon,
  type = 'button',
  className,
  children,
  ...rest
}: Props) {
  const isDisabled = Boolean(disabled || isLoading)
  const rootClass = buttonClasses({
    variant,
    size,
    fullWidth,
    loading: isLoading,
    disabled,
    className,
  })

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={rootClass}
      {...rest}
    >
      <span className={cx(content, isLoading && 'opacity-0')}>
        {leftIcon ? <span className="shrink-0">{leftIcon}</span> : null}

        <span className={label}>{children}</span>

        {rightIcon ? <span className="shrink-0">{rightIcon}</span> : null}
      </span>

      {isLoading ? (
        <span className={loader}>
          <span className="shrink-0">{loadingIcon ?? <Spinner uiSize="sm" />}</span>
          <span className="sr-only">Loading</span>
        </span>
      ) : null}
    </button>
  )
}
