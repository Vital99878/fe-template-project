import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Home, Menu, X } from 'lucide-react'

import { cx } from '@/shared/lib/cx'

import { ThemeSwitch } from '@/features'

const toolbar = 'bg-header text-on-dark p-4 shadow-lg'
const menuButton = 'rounded-lg p-2 transition-colors focus-visible:outline-on-dark'
const panel = cx(
  'fixed top-0 left-0 z-50 flex h-full w-80 flex-col',
  'bg-nav text-on-dark shadow-2xl',
  'transform transition-transform duration-300 ease-in-out',
)
const menuItem =
  'flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-header focus-visible:outline-on-dark'

export default function Header() {
  const [isOpen, setIsOpen] = useState(false)
  const panelClass = cx(panel, isOpen ? 'translate-x-0' : '-translate-x-full')

  return (
    <>
      <header className={cx('flex items-center', toolbar)}>
        <button
          onClick={() => setIsOpen(true)}
          className={cx(menuButton, 'hover:bg-nav-accent')}
          aria-label="Open menu"
        >
          <Menu size={24} />
        </button>
        <h1 className="mr-2 ml-4 text-xl font-semibold">
          <Link to="/" className="focus-visible:outline-on-dark block rounded-sm">
            <img src="/tanstack-word-logo-white.svg" alt="TanStack Logo" className="h-10" />
          </Link>
        </h1>
        <ThemeSwitch />
      </header>

      <aside className={panelClass}>
        <div className="border-nav-accent flex items-center justify-between border-b p-4">
          <h2 className="text-xl font-bold">Navigation</h2>
          <button
            onClick={() => setIsOpen(false)}
            className={cx(menuButton, 'hover:bg-header')}
            aria-label="Close menu"
          >
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto p-4">
          <Link
            to="/"
            onClick={() => setIsOpen(false)}
            className={menuItem}
            activeProps={{ className: 'bg-nav-active' }}
          >
            <Home size={20} />
            <span className="font-medium">Home</span>
          </Link>
        </nav>
      </aside>
    </>
  )
}
