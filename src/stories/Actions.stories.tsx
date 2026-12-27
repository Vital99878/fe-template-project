import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'

import { Button, LinkAsButton } from '@/shared/ui/button'
import { AppLink } from '@/shared/ui/link'

const meta = { title: 'Actions/Links', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta

export const Navigation: StoryObj<typeof meta> = {
  render: function Render() {
    const [count, setCount] = useState(0)
    const [router] = useState(() =>
      createRouter({
        history: createMemoryHistory({ initialEntries: ['/'] }),
        routeTree: createRootRoute({
          component: () => (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <LinkAsButton to="/" hash="profile" activeOptions={{ includeHash: true }}>
                  Профиль
                </LinkAsButton>
                <LinkAsButton variant="secondary" size="sm" to="/" hash="settings">
                  Настройки
                </LinkAsButton>
                <LinkAsButton variant="ghost" size="lg" to="/" hash="draft">
                  Черновик
                </LinkAsButton>
                <LinkAsButton variant="danger" to="/" hash="trash">
                  Корзина
                </LinkAsButton>
                <LinkAsButton disabled to="/" hash="team">
                  Команда
                </LinkAsButton>
                <LinkAsButton isLoading variant="secondary" to="/" hash="reports">
                  Отчёты
                </LinkAsButton>
              </div>
              <LinkAsButton variant="secondary" to="/" hash="history">
                История изменений проекта за весь период работы команды
              </LinkAsButton>
              <div className="flex flex-wrap items-center gap-4">
                <AppLink
                  to="/"
                  hash="help"
                  activeOptions={{ includeHash: true }}
                  underline="always"
                >
                  Помощь
                </AppLink>
                <AppLink variant="muted" size="sm" to="/" hash="details">
                  Подробности
                </AppLink>
                <AppLink variant="danger" to="/" hash="errors">
                  Ошибки
                </AppLink>
                <AppLink href="#blocked" disabled>
                  Закрытый раздел
                </AppLink>
              </div>
              <div className="bg-welcome rounded-md p-4">
                <AppLink variant="onDark" to="/" hash="guide">
                  Руководство
                </AppLink>
              </div>
            </>
          ),
        }),
      }),
    )
    return (
      <div className="mx-auto grid max-w-lg gap-5 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => setCount((value) => value + 1)}>Добавить</Button>
          <output>Добавлено · {count}</output>
        </div>
        <RouterProvider router={router} />
      </div>
    )
  },
}
