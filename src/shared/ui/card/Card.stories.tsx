import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'

import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { AppLink } from '@/shared/ui/link'
import { Textarea } from '@/shared/ui/textarea'

import { Card } from './Card'

const meta = {
  title: 'shared/ui/Card',
  component: Card,
} satisfies Meta<typeof Card>

export default meta

function Example() {
  return (
    <Card className="grid gap-4 p-5">
      <h2 id="profile" className="font-heading">
        Профиль
      </h2>
      <div className="flex flex-wrap gap-3">
        <AppLink href="#profile">Профиль</AppLink>
        <AppLink variant="muted" href="#description">
          Описание
        </AppLink>
        <AppLink variant="danger" href="#errors">
          Ошибки
        </AppLink>
      </div>
      <div id="errors">
        <Field label="Город" error="Укажите город">
          <Input fullWidth />
        </Field>
      </div>
      <div id="description">
        <Field label="Описание" hint="Необязательно">
          <Textarea />
        </Field>
      </div>
    </Card>
  )
}

export const Theme: StoryObj<typeof meta> = {
  render: () => {
    const router = createRouter({
      history: createMemoryHistory({ initialEntries: ['/'] }),
      routeTree: createRootRoute({ component: Example }),
    })
    return <RouterProvider router={router} />
  },
}
