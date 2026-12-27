import { Link } from '@tanstack/react-router'
import type React from 'react'
import type { ReactNode } from 'react'

import { cx } from '@/shared/lib/cx'
import { linkDestination } from '@/shared/ui/link'
import { Spinner } from '@/shared/ui/spinner'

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

  const hidden = isLoading && 'opacity-0'
  const icon = cx('shrink-0', hidden)
  const label = cx('min-w-0 truncate', hidden)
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
      disabled={isDisabled}
      {...linkDestination(rest, isDisabled)}
      aria-busy={isLoading || rest['aria-busy']}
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
          {leftIcon ? <span className={icon}>{leftIcon}</span> : null}
          <span className={label}>
            {typeof children === 'function' ? children(state) : children}
          </span>
          {rightIcon ? <span className={icon}>{rightIcon}</span> : null}
          {isLoading ? <Spinner className="absolute" uiSize="sm" /> : null}
        </>
      )}
    </Link>
  )
}
