import { Link } from '@tanstack/react-router'
import type React from 'react'

import type { LinkSize, LinkUnderline, LinkVariant } from './linkClasses'
import { linkClasses } from './linkClasses'
import { linkDestination } from './linkDestination'

type RouterLinkProps = React.ComponentProps<typeof Link>

type Props = Omit<RouterLinkProps, 'className'> & {
  variant?: LinkVariant
  size?: LinkSize
  underline?: LinkUnderline
  className?: string
}

export function AppLink({
  variant,
  size,
  underline,
  className,
  children,
  disabled,
  tabIndex,
  onClick,
  ...rest
}: Props) {
  const rootClass = linkClasses({ variant, size, underline, disabled, className })
  return (
    <Link
      {...rest}
      className={rootClass}
      disabled={disabled}
      {...linkDestination(rest, disabled)}
      tabIndex={disabled ? -1 : tabIndex}
      onClick={
        disabled
          ? (event) => {
              event.preventDefault()
              event.stopPropagation()
            }
          : onClick
      }
    >
      {children}
    </Link>
  )
}
