import type { HTMLAttributes } from 'react'

import { skeletonClasses } from './skeletonClasses'

/** Высоту и ширину задаёт родитель через className. */
type Props = HTMLAttributes<HTMLDivElement>

export function Skeleton({ className, ...rest }: Props) {
  return <div className={skeletonClasses({ className })} {...rest} />
}
