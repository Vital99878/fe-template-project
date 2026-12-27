import { useState } from 'react'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'

import { cx } from '@/shared/lib/cx'
import { Button, LinkAsButton } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Input } from '@/shared/ui/input'
import { Textarea } from '@/shared/ui/textarea'

import { colorGroups, colorName } from './colorRoles'
import { Guide, Section, useTokens } from './Guide'

function Example() {
  return (
    <Card data-example="controls" className="grid gap-5 p-5 sm:grid-cols-2">
      <label className="text-ui space-y-1">
        Название проекта
        <Input fullWidth placeholder="Название" defaultValue="Атлас" />
      </label>
      <label className="text-ui space-y-1">
        Описание
        <Textarea placeholder="Добавьте описание" uiSize="sm" />
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <Button>Сохранить</Button>
        <Button variant="secondary">Отменить</Button>
        <LinkAsButton variant="secondary" href="#palette">
          К палитре
        </LinkAsButton>
      </div>
    </Card>
  )
}

function Swatch({ utility, pair }: { utility: string; pair: string | null }) {
  const outline = utility.startsWith('outline-')
  const border = utility.startsWith('border-')
  return (
    <div
      className={cx(
        'grid h-20 place-items-center rounded-sm',
        utility,
        pair,
        outline && 'outline-(length:--focus-width) outline-offset-(--focus-offset)',
        border && 'border-4',
      )}
      data-sample={outline ? 'outline' : border ? 'border' : pair ? 'text' : 'decoration'}
    >
      {pair && !outline && !border ? <span className="text-heading font-heading">Аа</span> : null}
    </div>
  )
}

export function ColorGuide() {
  const value = useTokens()
  const [router] = useState(() =>
    createRouter({
      history: createMemoryHistory({ initialEntries: ['/'] }),
      routeTree: createRootRoute({ component: Example }),
    }),
  )
  return (
    <Guide
      title="Цветовые роли"
      intro="Переключите Light и Dark в панели. Образцы показывают текущие цвета, включая пары фона и текста."
    >
      <RouterProvider router={router} />
      <div id="palette" className="space-y-10">
        {colorGroups.map(({ title, fixed, samples }) => (
          <Section key={title} title={title}>
            {fixed && <p className="text-muted text-ui">Значения одинаковы в обеих темах.</p>}
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {samples.map(([utility, pair, purpose]) => {
                const name = colorName(utility)
                return (
                  <li
                    key={name}
                    data-role={name}
                    className="border-border bg-card text-card-fg min-w-0 space-y-3 rounded-md border p-4"
                  >
                    <Swatch utility={utility} pair={pair} />
                    <div className="space-y-1">
                      <h3 className="text-ui font-label">{purpose}</h3>
                      <code className="text-ui block wrap-anywhere">{name}</code>
                      <output className="text-muted text-caption block font-mono wrap-anywhere">
                        {value(name)}
                      </output>
                    </div>
                    <code className="text-caption bg-muted-bg text-muted block rounded-sm px-2 py-1.5 wrap-anywhere">
                      {cx(utility, pair)}
                    </code>
                  </li>
                )
              })}
            </ul>
          </Section>
        ))}
      </div>
    </Guide>
  )
}
