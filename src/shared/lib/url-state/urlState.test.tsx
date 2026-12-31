import { act, renderHook } from '@testing-library/react'
import { MemoryRouter, useNavigationType } from 'react-router-dom'
import { expect, it, vi } from 'vitest'

import { parseEnum, parseNumberEnum } from './primitives'
import { useUrlState } from './urlState'

it('парсеры возвращают разрешённое значение или запасной вариант', () => {
  const values = ['open', 'done'] as const
  expect(parseEnum('done', values, 'open')).toBe('done')
  expect(parseEnum('other', values, 'open')).toBe('open')
  expect(parseEnum(null, values, 'open')).toBe('open')
  expect(parseNumberEnum('50', [20, 50], 20)).toBe(50)
  expect(parseNumberEnum('11', [20, 50], 20)).toBe(20)
})

it.each([
  [undefined, 'REPLACE'],
  [false, 'PUSH'],
] as const)(
  'normalize получает патч, serialize — нормализованное состояние, replace=%s',
  (replace, action) => {
    type State = { q: string; page: number }
    const parse = (params: URLSearchParams) => ({
      q: params.get('q') ?? '',
      page: Number(params.get('page')),
    })
    const serialize = vi.fn(({ q, page }: State) => new URLSearchParams({ q, page: String(page) }))
    const normalize = vi.fn((next: State) => ({ ...next, page: 1 }))
    const { result } = renderHook(
      () => {
        const [state, setState] = useUrlState({ parse, serialize }, { normalize, replace })
        return { state, setState, navigation: useNavigationType() }
      },
      {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/?q=abc&page=4']}>{children}</MemoryRouter>
        ),
      },
    )
    act(() => result.current.setState({ q: 'новое' }))
    expect(normalize).toHaveBeenCalledWith(
      { q: 'новое', page: 4 },
      { q: 'новое' },
      { q: 'abc', page: 4 },
    )
    expect(serialize).toHaveBeenCalledWith({ q: 'новое', page: 1 })
    expect(result.current.state).toEqual({ q: 'новое', page: 1 })
    expect(result.current.navigation).toBe(action)
  },
)
