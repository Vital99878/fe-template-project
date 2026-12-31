import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Home, Menu, X } from 'lucide-react'

import { cx } from '@/shared/lib/cx'

import { ThemeSwitch } from '@/features/theme-switch'

const toolbar = 'bg-header text-on-dark p-4 shadow-raised'
const menuButton = 'rounded-lg p-2 transition-colors outline-on-dark'
const panel = cx(
  'fixed top-0 left-0 z-(--z-nav) flex h-full w-80 flex-col',
  'bg-nav text-on-dark shadow-panel',
  'transform transition-transform duration-(--duration-panel) ease-(--ease-panel)',
)
const menuItem =
  'flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-nav-accent outline-on-dark'

export function Header() {
  const [isOpen, setIsOpen] = useState(false)
  const panelId = useId()
  const opener = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    if (isOpen) closeButton.current?.focus()
  }, [isOpen])

  function closeMenu() {
    setIsOpen(false)
    opener.current?.focus()
  }

  const panelClass = cx(panel, isOpen ? 'translate-x-0' : '-translate-x-full')

  return (
    <>
      <header className={cx('flex items-center', toolbar)}>
        <button
          ref={opener}
          type="button"
          aria-controls={panelId}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(true)}
          className={cx(menuButton, 'hover:bg-nav-accent')}
          aria-label="Open menu"
        >
          <Menu className="size-icon-lg" />
        </button>
        <h1 className="text-heading font-heading mr-2 ml-4">
          <Link to="/" className="outline-on-dark block rounded-sm">
            <img src="/tanstack-word-logo-white.svg" alt="TanStack Logo" className="h-10" />
          </Link>
        </h1>
        <ThemeSwitch />
      </header>

      <aside
        id={panelId}
        className={panelClass}
        inert={!isOpen}
        aria-hidden={!isOpen}
        onKeyDown={(event) => {
          if (event.key === 'Escape') closeMenu()
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false)
        }}
      >
        <div className="border-nav-accent flex items-center justify-between border-b p-4">
          <h2 className="text-heading font-heading">Navigation</h2>
          <button
            ref={closeButton}
            type="button"
            onClick={closeMenu}
            className={cx(menuButton, 'hover:bg-nav-accent')}
            aria-label="Close menu"
          >
            <X className="size-icon-lg" />
          </button>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto p-4">
          <Link
            to="/"
            onClick={closeMenu}
            className={menuItem}
            activeProps={{ className: 'bg-nav-active' }}
          >
            <Home className="size-icon-md" />
            <span className="font-label">Home</span>
          </Link>
        </nav>
      </aside>
    </>
  )
}
