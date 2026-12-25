// @vitest-environment jsdom
import { RouterProvider, createMemoryHistory, createRouter } from '@tanstack/react-router'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { routeTree } from './routeTree.gen'

vi.mock('@tanstack/react-devtools', () => ({ TanStackDevtools: () => null }))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('главная страница загружается, меню открывается и закрывается', async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  render(<RouterProvider router={router} />)

  await screen.findByRole('link', { name: 'Learn React' })
  const menu = screen.getByRole('complementary')
  expect(menu.classList).toContain('-translate-x-full')
  fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
  expect(menu.classList).toContain('translate-x-0')
  fireEvent.click(screen.getByRole('button', { name: 'Close menu' }))
  expect(menu.classList).toContain('-translate-x-full')
})
