import { Link } from '@tanstack/react-router'
import type React from 'react'

import type { LinkSize, LinkUnderline, LinkVariant } from './linkClasses'
import { linkClasses } from './linkClasses'

type RouterLinkProps = React.ComponentProps<typeof Link>

type Props = Omit<RouterLinkProps, 'className'> & {
  variant?: LinkVariant
  size?: LinkSize
  underline?: LinkUnderline
  className?: string
}

export function AppLink({ variant, size, underline, className, children, ...rest }: Props) {
  const rootClass = linkClasses({ variant, size, underline, className })
  return (
    <Link {...rest} className={rootClass}>
      {children}
    </Link>
  )
}
