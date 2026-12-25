import { Link } from '@tanstack/react-router'
import type React from 'react'
import type { ReactNode } from 'react'

import type { ButtonSize, ButtonVariant } from './buttonClasses'
import { buttonClasses } from './buttonClasses'

type RouterLinkProps = React.ComponentProps<typeof Link>

type Props = RouterLinkProps & {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  isLoading?: boolean
  disabled?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

export function LinkAsButton({
  variant,
  size,
  fullWidth,
  isLoading,
  disabled,
  leftIcon,
  rightIcon,
  className,
  children,
  onClick,
  tabIndex,
  ...rest
}: Props) {
  const isDisabled = disabled || isLoading

  const rootClass = buttonClasses({
    variant,
    size,
    fullWidth,
    loading: isLoading,
    disabled,
    className,
  })

  return (
    <Link
      {...rest}
      onClick={(e) => {
        if (isDisabled) {
          e.preventDefault()
          e.stopPropagation()
          return
        }
        onClick?.(e)
      }}
      aria-disabled={isDisabled || undefined}
      tabIndex={isDisabled ? -1 : tabIndex}
      className={rootClass}
    >
      {(state) => (
        <>
          {leftIcon ? <span className="shrink-0">{leftIcon}</span> : null}
          <span className="min-w-0">
            {typeof children === 'function' ? children(state) : children}
          </span>
          {rightIcon ? <span className="shrink-0">{rightIcon}</span> : null}
          {isLoading ? <span className="sr-only">Loading</span> : null}
        </>
      )}
    </Link>
  )
}
