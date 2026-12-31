import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { RouteErrorBoundary } from './RouteErrorBoundary'

vi.mock('@/shared/ui/blocks', () => ({
  ErrorScreen: ({ onRetry }: { onRetry: () => void }) => (
    <button onClick={onRetry}>Повторить</button>
  ),
}))

afterEach(() => {
  vi.restoreAllMocks()
})

it('обрабатывает отказ обновления кеша и не сбрасывает маршрут раньше времени', async () => {
  const client = new QueryClient()
  const cause = new Error('Сбой обновления')
  const invalidate = vi.spyOn(client, 'invalidateQueries').mockRejectedValue(cause)
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const reset = vi.fn()
  const key = ['GET', '/me']
  const error = Object.assign(new Error(), { __queryKey: key })
  render(
    <QueryClientProvider client={client}>
      <RouteErrorBoundary error={error} reset={reset} />
    </QueryClientProvider>,
  )
  fireEvent.click(screen.getByRole('button'))
  await waitFor(() => expect(log).toHaveBeenCalledWith('Не удалось повторить запрос', cause))
  expect(log).toHaveBeenCalledOnce()
  expect(invalidate).toHaveBeenCalledWith({ queryKey: key, exact: true })
  expect(reset).not.toHaveBeenCalled()
})
