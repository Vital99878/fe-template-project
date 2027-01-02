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

function clickRetry(client: QueryClient, error: Error) {
  const reset = vi.fn()
  render(
    <QueryClientProvider client={client}>
      <RouteErrorBoundary error={error} reset={reset} />
    </QueryClientProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  return reset
}

it.each([
  ['отсутствует', new Error()],
  ['равен undefined', Object.assign(new Error(), { __queryKey: undefined })],
  ['не является массивом', Object.assign(new Error(), { __queryKey: '/me' })],
])('сбрасывает маршрут без инвалидации, если ключ %s', (_, error) => {
  const client = new QueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  const profile = ['GET', '/me']
  const users = ['GET', '/users']
  client.setQueryData(profile, { name: 'Анна' })
  client.setQueryData(users, [])

  const reset = clickRetry(client, error)

  expect(client.getQueryState(profile)?.isInvalidated).toBe(false)
  expect(client.getQueryState(users)?.isInvalidated).toBe(false)
  expect(invalidate).not.toHaveBeenCalled()
  expect(reset).toHaveBeenCalledOnce()
})

it('инвалидирует только точный ключ и затем сбрасывает маршрут', async () => {
  const client = new QueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  const key = ['GET', '/users']
  const page = [...key, { query: { page: 2 } }]
  client.setQueryData(key, [])
  client.setQueryData(page, [])

  const reset = clickRetry(client, Object.assign(new Error(), { __queryKey: key }))

  expect(reset).not.toHaveBeenCalled()
  await waitFor(() => expect(reset).toHaveBeenCalledOnce())
  expect(invalidate).toHaveBeenCalledExactlyOnceWith({ queryKey: key, exact: true })
  expect(client.getQueryState(key)?.isInvalidated).toBe(true)
  expect(client.getQueryState(page)?.isInvalidated).toBe(false)
})

it('обрабатывает отказ обновления кеша и не сбрасывает маршрут раньше времени', async () => {
  const client = new QueryClient()
  const cause = new Error('Сбой обновления')
  const invalidate = vi.spyOn(client, 'invalidateQueries').mockRejectedValue(cause)
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const key = ['GET', '/me']
  const reset = clickRetry(client, Object.assign(new Error(), { __queryKey: key }))

  await waitFor(() => expect(log).toHaveBeenCalledWith('Не удалось повторить запрос', cause))
  expect(log).toHaveBeenCalledOnce()
  expect(invalidate).toHaveBeenCalledWith({ queryKey: key, exact: true })
  expect(reset).not.toHaveBeenCalled()
})
