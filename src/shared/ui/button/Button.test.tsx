import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { AppLink } from '@/shared/ui/link'

import { Button } from './Button'
import { LinkAsButton } from './LinkAsButton'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('по умолчанию использует primary, md и сохраняет внешний класс', () => {
  render(<Button className="self-end">Сохранить</Button>)

  const button = screen.getByRole('button', { name: 'Сохранить' })
  expect(button).toHaveAttribute('type', 'button')
  expect(button).toHaveClass('bg-primary', 'h-control-md', 'active:translate-y-px', 'self-end')
  expect(button).not.toHaveClass('w-full')
  expect(button).toBeEnabled()
})

it('при загрузке сохраняет содержимое и блокирует действие даже с disabled', () => {
  const click = vi.fn()
  render(
    <Button
      variant="danger"
      size="lg"
      fullWidth
      disabled
      isLoading
      leftIcon="←"
      rightIcon="→"
      onClick={click}
    >
      Удалить
    </Button>,
  )

  const button = screen.getByRole('button')
  expect(button).toBeDisabled()
  expect(button).toHaveAttribute('aria-busy', 'true')
  expect(button).toHaveClass('bg-danger', 'h-control-lg', 'w-full', 'cursor-wait')
  expect(button).not.toHaveClass('cursor-not-allowed')
  expect(button).not.toHaveClass('active:translate-y-px')
  expect(button).toHaveTextContent('←Удалить→')
  expect(screen.getByText('Удалить')).toHaveClass('truncate')
  expect(screen.getByRole('status')).toBeInTheDocument()
  fireEvent.click(button)
  expect(click).not.toHaveBeenCalled()
})

it.each([
  { disabled: true, isLoading: false, cursor: 'cursor-not-allowed' },
  { disabled: false, isLoading: true, cursor: 'cursor-wait' },
  { disabled: true, isLoading: true, cursor: 'cursor-wait' },
])(
  'блокирует ссылку при disabled=$disabled и isLoading=$isLoading',
  async ({ disabled, isLoading, cursor }) => {
    vi.stubGlobal('scrollTo', vi.fn())
    const click = vi.fn()
    const root = createRootRoute({
      component: () => (
        <LinkAsButton
          to="/profile/me"
          size="sm"
          variant="secondary"
          className="self-start"
          disabled={disabled}
          isLoading={isLoading}
          onClick={click}
          tabIndex={0}
        >
          {({ isActive }) => (isActive ? 'Здесь' : 'Профиль')}
        </LinkAsButton>
      ),
    })
    const profile = createRoute({ getParentRoute: () => root, path: '/profile/me' })
    const history = createMemoryHistory({ initialEntries: ['/'] })
    const router = createRouter({ routeTree: root.addChildren([profile]), history })
    render(<RouterProvider router={router} />)

    const link = await screen.findByRole('link', { name: /Профиль/ })
    expect(link).toHaveClass(
      isLoading ? 'bg-secondary' : 'bg-disabled',
      'h-control-sm',
      'self-start',
      cursor,
    )
    expect(link).toHaveAttribute('aria-disabled', 'true')
    expect(link).not.toHaveAttribute('href')
    if (isLoading) {
      expect(link).toHaveAttribute('aria-busy', 'true')
      expect(screen.getByRole('status')).toBeInTheDocument()
    }
    expect(link).toHaveAttribute('tabindex', '-1')
    expect(fireEvent.click(link)).toBe(false)
    expect(click).not.toHaveBeenCalled()
    expect(history.location.pathname).toBe('/')
  },
)

it('кнопка не вызывает действие при повторном нажатии во время загрузки или блокировки', () => {
  const click = vi.fn()
  const { rerender } = render(<Button onClick={click}>Далее</Button>)
  const button = screen.getByRole('button')
  fireEvent.click(button)
  rerender(
    <Button onClick={click} isLoading>
      Далее
    </Button>,
  )
  fireEvent.click(button)
  rerender(
    <Button onClick={click} disabled>
      Далее
    </Button>,
  )
  fireEvent.click(button)
  expect(click).toHaveBeenCalledTimes(1)
})

it('отключает внешний адрес при блокировке и загрузке', async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  const click = vi.fn()
  const routeTree = createRootRoute({
    component: () => (
      <>
        <AppLink disabled to="https://example.org/help" onClick={click}>
          Помощь
        </AppLink>
        <LinkAsButton isLoading to="https://example.org/file" onClick={click}>
          Файл
        </LinkAsButton>
      </>
    ),
  })
  const history = createMemoryHistory({ initialEntries: ['/'] })
  const router = createRouter({ routeTree, history })
  render(<RouterProvider router={router} />)
  const links = await screen.findAllByRole('link')
  expect(links).toHaveLength(2)
  for (const link of links) {
    expect(link).not.toHaveAttribute('href')
    expect(link).not.toHaveAttribute('aria-current')
    expect(link).toHaveAttribute('aria-disabled', 'true')
    expect(fireEvent.click(link)).toBe(false)
  }
  expect(click).not.toHaveBeenCalled()
})
