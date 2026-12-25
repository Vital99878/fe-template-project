import { expect, it } from 'vitest'

import { linkClasses } from './linkClasses'

it.each([
  ['hover', 'hover:underline', 'underline'],
  ['always', 'underline', 'no-underline'],
  ['never', 'no-underline', 'hover:underline'],
] as const)(
  'задаёт режим подчёркивания %s и сохраняет внешний класс',
  (underline, included, excluded) => {
    const classes = linkClasses({ underline, variant: 'muted', className: 'self-start' }).split(' ')
    expect(classes).toEqual(expect.arrayContaining([included, 'text-muted', 'self-start']))
    expect(classes).not.toContain(excluded)
  },
)
