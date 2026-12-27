import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { InlineError } from '@/shared/ui/inline-error'
import { Skeleton } from '@/shared/ui/skeleton'
import { Spinner } from '@/shared/ui/spinner'

const meta = { title: 'Feedback/Status', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta

export const Loading: StoryObj<typeof meta> = {
  render: () => (
    <div className="mx-auto max-w-md space-y-5 p-5">
      <div className="flex items-center gap-4">
        <Spinner uiSize="sm" label="Загрузка списка" />
        <Spinner label="Загрузка карточки" />
        <Spinner uiSize="lg" label="Загрузка страницы" />
      </div>
      <div aria-hidden="true" className="space-y-2">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    </div>
  ),
}

export const Retry: StoryObj<typeof meta> = {
  render: function Render() {
    const [attempts, setAttempts] = useState(0)
    return (
      <div className="mx-auto max-w-md space-y-4 p-5">
        <InlineError
          title="Не удалось загрузить отчёт"
          error={{
            code: 'NETWORK',
            message: 'Соединение прервано. Проверьте подключение и повторите попытку.',
            requestId: 'report_0123456789abcdef0123456789abcdef0123456789abcdef',
          }}
          showMeta
          onRetry={() => setAttempts((count) => count + 1)}
        />
        <output className="text-ui text-muted block">Повторных попыток · {attempts}</output>
      </div>
    )
  },
}
