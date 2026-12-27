import { expect, it } from 'vitest'

import { linkClasses } from './linkClasses'

it('различает ссылки на обычной и постоянно тёмной поверхности', () => {
  expect(linkClasses().split(' ')).toContain('text-link')
  expect(linkClasses({ variant: 'onDark' }).split(' ')).toEqual(
    expect.arrayContaining([
      'text-link-on-dark',
      'hover:text-on-dark',
      'focus-visible:outline-on-dark',
    ]),
  )
})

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
