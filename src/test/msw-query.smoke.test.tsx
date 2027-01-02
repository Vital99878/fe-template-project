import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, renderHook, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { endpoints } from '@/shared/api'
import { apiQueryKey, useApiQuery } from '@/shared/api/reactQuery'

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  })
}

function Me() {
  const q = useApiQuery(endpoints.auth.me)

  if (q.status === 'pending') return <div>loading</div>
  if (q.status === 'error') return <div>error: {q.error.code}</div>

  return <div>{q.data.name}</div>
}

describe('MSW + React Query', () => {
  it('returns mocked /me data', async () => {
    const qc = createTestQueryClient()

    render(
      <QueryClientProvider client={qc}>
        <Me />
      </QueryClientProvider>,
    )

    // loading сначала
    expect(screen.getByText('loading')).toBeTruthy()

    // потом приходит мок-ответ из MSW handlers
    const el = await screen.findByText('Виталий')
    expect(el).toBeTruthy()
  })
})

describe('Изоляция кеша пользователей', () => {
  it('разделяет профили по id при одинаковом шаблоне пути', async () => {
    const client = createTestQueryClient()
    const endpoint = endpoints.users.byId
    const first = { path: { id: '1' } }
    const second = { path: { id: '2' } }
    const { result, rerender, unmount } = renderHook((args) => useApiQuery(endpoint, args), {
      initialProps: first,
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    })

    await waitFor(() => expect(result.current.data?.id).toBe('1'))
    const original = result.current.data
    rerender(second)
    await waitFor(() => expect(result.current.data?.id).toBe('2'))
    const updated = { ...result.current.data, name: 'Новое имя' }
    unmount()

    const secondKey = apiQueryKey(endpoint, second)
    expect(client.getQueryData(secondKey)).toMatchObject({ id: '2' })
    client.setQueryData(secondKey, updated)
    expect(client.getQueryData(secondKey)).toEqual(updated)
    expect(client.getQueryData(apiQueryKey(endpoint, first))).toEqual(original)
  })

  it.each([
    { field: 'page', page: 2, limit: 10 },
    { field: 'limit', page: 1, limit: 20 },
  ])('разделяет выдачи при изменении только $field', async ({ page, limit }) => {
    const client = createTestQueryClient()
    const endpoint = endpoints.users.search
    const first = { query: { q: '', page: 1, limit: 10 } }
    const second = { query: { q: '', page, limit } }
    const { result, rerender, unmount } = renderHook((args) => useApiQuery(endpoint, args), {
      initialProps: first,
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    })

    await waitFor(() => expect(result.current.data).toMatchObject({ page: 1, limit: 10 }))
    const original = result.current.data
    rerender(second)
    await waitFor(() => expect(result.current.data).toMatchObject({ page, limit }))
    expect(result.current.data?.items).toHaveLength(limit)
    const updated = { ...result.current.data, items: [] }
    unmount()

    const secondKey = apiQueryKey(endpoint, second)
    expect(client.getQueryData(secondKey)).toMatchObject({ page, limit })
    client.setQueryData(secondKey, updated)
    expect(client.getQueryData(secondKey)).toEqual(updated)
    expect(client.getQueryData(apiQueryKey(endpoint, first))).toEqual(original)
  })
})
