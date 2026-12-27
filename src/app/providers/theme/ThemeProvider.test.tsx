import { StrictMode } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import type { ResolvedTheme, ThemeMode } from '@/shared/lib/theme'
import { useTheme } from '@/shared/lib/theme'

import { ThemeSwitch } from '@/features/theme-switch'

import { ThemeProvider } from './index'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.removeItem('theme:mode')
  document.documentElement.classList.remove('dark')
  delete document.documentElement.dataset.theme
})

function mockSystem(initial: ResolvedTheme) {
  const listeners = new Set<() => void>()
  const media = {
    matches: initial === 'dark',
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }
  vi.stubGlobal('matchMedia', (query: string) => {
    expect(query).toBe('(prefers-color-scheme: dark)')
    return media
  })
  return {
    listeners,
    change(theme: ResolvedTheme) {
      act(() => {
        media.matches = theme === 'dark'
        listeners.forEach((notify) => notify())
      })
    },
  }
}

function CurrentTheme() {
  const { mode, resolved } = useTheme()
  return (
    <output>
      {mode}/{resolved}
    </output>
  )
}

function mount() {
  return render(
    <StrictMode>
      <ThemeProvider>
        <ThemeSwitch />
        <CurrentTheme />
      </ThemeProvider>
    </StrictMode>,
  )
}

const button = (mode: ThemeMode) => screen.getByRole('button', { name: new RegExp(mode, 'i') })

function expectTheme(mode: ThemeMode, resolved: ResolvedTheme) {
  expect(document.documentElement).toHaveAttribute('data-theme', resolved)
  expect(document.documentElement.classList.contains('dark')).toBe(resolved === 'dark')
  expect(screen.getByRole('status')).toHaveTextContent(`${mode}/${resolved}`)
  expect(screen.getByRole('button', { pressed: true })).toBe(button(mode))
}

it.each([
  ['light', 'dark'],
  ['dark', 'light'],
] as const)('после смены ОС с %s на %s применяет ручной выбор и возврат в System', (from, to) => {
  const system = mockSystem(from)
  mount()
  fireEvent.click(button('system'))
  expectTheme('system', from)
  system.change(to)
  expectTheme('system', to)
  fireEvent.click(button(from))
  expectTheme(from, from)
  expect(system.listeners.size).toBe(0)
  expect(localStorage.getItem('theme:mode')).toBe(from)
  system.change(from)
  system.change(to)
  expectTheme(from, from)
  fireEvent.click(button('system'))
  expectTheme('system', to)
  expect(localStorage.getItem('theme:mode')).toBe('system')
})

it('в StrictMode сохраняет одну подписку и снимает её при размонтировании', () => {
  const system = mockSystem('dark')
  const first = mount()
  expect(system.listeners.size).toBe(1)
  first.unmount()
  expect(system.listeners.size).toBe(0)
  system.change('light')
  const second = mount()
  expectTheme('system', 'light')
  expect(system.listeners.size).toBe(1)
  system.change('dark')
  expectTheme('system', 'dark')
  second.unmount()
  expect(system.listeners.size).toBe(0)
})

it('восстанавливает ручной выбор при повторном запуске', () => {
  mockSystem('dark')
  const view = mount()
  fireEvent.click(button('light'))
  view.unmount()
  mount()
  expectTheme('light', 'light')
})

it('использует System при неизвестном значении', () => {
  localStorage.setItem('theme:mode', 'unknown')
  mockSystem('dark')
  mount()
  expectTheme('system', 'dark')
})

it('без matchMedia использует светлую системную тему', () => {
  vi.stubGlobal('matchMedia', undefined)
  mount()
  expectTheme('system', 'light')
  fireEvent.click(button('dark'))
  expectTheme('dark', 'dark')
})

it('при отказе чтения использует System и сохраняет следующий выбор', () => {
  mockSystem('dark')
  const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('Denied', 'SecurityError')
  })
  mount()
  expectTheme('system', 'dark')
  read.mockRestore()
  fireEvent.click(button('light'))
  expect(localStorage.getItem('theme:mode')).toBe('light')
})

it('при отказе записи меняет режим в памяти', () => {
  mockSystem('light')
  localStorage.setItem('theme:mode', 'dark')
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError')
  })
  mount()
  expectTheme('dark', 'dark')
  fireEvent.click(button('system'))
  expect(write).toHaveBeenCalledWith('theme:mode', 'system')
  expectTheme('system', 'light')
  expect(localStorage.getItem('theme:mode')).toBe('dark')
})
