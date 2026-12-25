import { Link } from '@tanstack/react-router'
import type React from 'react'

import type { LinkSize, LinkVariant } from './linkClasses'
import { linkClasses } from './linkClasses'

type RouterLinkProps = React.ComponentProps<typeof Link>

type Props = Omit<RouterLinkProps, 'className'> & {
  variant?: LinkVariant
  size?: LinkSize
  underline?: 'hover' | 'always' | 'never'
  className?: string
}

export function AppLink({
  variant = 'default',
  size = 'md',
  underline = 'hover',
  className,
  children,
  ...rest
}: Props) {
  return (
    <Link {...rest} className={linkClasses({ variant, size, underline, className })}>
      {children}
    </Link>
  )
}
