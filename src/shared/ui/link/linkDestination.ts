import type { Link } from '@tanstack/react-router'
import type { ComponentProps } from 'react'

type Destination = Pick<ComponentProps<typeof Link>, 'to' | 'href'>

export function linkDestination({ to, href }: Destination, disabled?: boolean): Destination {
  // У прямого внешнего to Router пропускает обработку disabled.
  // Внутренний to нужен даже при блокировке для вычисления isActive.
  if (disabled && to && URL.canParse(to)) return { to: undefined, href: to }
  return { to, href }
}
