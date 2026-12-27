import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { App } from '@/app/App'

vi.mock('@tanstack/react-devtools', () => ({ TanStackDevtools: () => null }))
vi.mock('@tanstack/react-query-devtools', () => ({ ReactQueryDevtools: () => null }))

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.removeItem('theme:mode')
  document.documentElement.classList.remove('dark')
  delete document.documentElement.dataset.theme
})

test('главная страница, меню, переключение темы и профиль с данными MSW', async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  render(<App />)

  await screen.findByRole('link', { name: 'Learn React' })
  const menu = screen.getByRole('complementary')
  expect(menu).toHaveClass('-translate-x-full')
  fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
  expect(menu).toHaveClass('translate-x-0')
  fireEvent.click(screen.getByRole('button', { name: 'Close menu' }))
  expect(menu).toHaveClass('-translate-x-full')

  fireEvent.click(screen.getByRole('button', { name: 'Dark' }))
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  fireEvent.click(screen.getByRole('link', { name: 'Profile' }))
  expect(await screen.findByText('Виталий')).toBeInTheDocument()
  expect(window.location.pathname).toBe('/profile/me')
})
