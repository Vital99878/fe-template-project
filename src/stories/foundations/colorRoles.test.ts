import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

import { colorGroups, colorName } from './colorRoles'

function roles(file: string) {
  const css = readFileSync(`src/app/styles/tokens/${file}.css`, 'utf8')
  return Array.from(css.matchAll(/^\s*(--color-[\w-]+):/gm), ([, name]) => name).sort()
}

it('каждая цветовая роль имеет один образец и значение в обеих темах', () => {
  const light = roles('colors')
  const dark = roles('colors-dark')
  const samples = colorGroups.flatMap((group) => group.samples)
  const fixed = colorGroups.filter((group) => group.fixed).flatMap((group) => group.samples)
  expect(samples.map(([utility]) => colorName(utility)).sort()).toEqual(light)
  expect(new Set(light).size).toBe(light.length)
  expect([...dark, ...fixed.map(([utility]) => colorName(utility))].sort()).toEqual(light)
  for (const [utility, pair] of samples) {
    if (pair) expect(light).toContain(colorName(pair))
    else expect(['bg-skeleton', 'bg-overlay']).toContain(utility)
  }
})
