import { createFileRoute } from '@tanstack/react-router'

import { cx } from '@/shared/lib/cx'
import { AppLink } from '@/shared/ui'

import logo from '../logo.svg'

const welcome = 'bg-welcome text-[calc(10px+2vmin)] text-on-dark'
const mark = 'pointer-events-none h-[40vmin] animate-[spin_20s_linear_infinite]'

export const Route = createFileRoute('/')({
  component: App,
})

function App() {
  return (
    <div className="text-center">
      <header
        className={cx('flex min-h-screen flex-col items-center justify-center gap-2', welcome)}
      >
        <img src={logo} className={mark} alt="logo" />
        <p>
          Edit <code className="text-code">src/routes/index.tsx</code> and save to reload.
        </p>
        <AppLink
          variant="onDark"
          href="https://reactjs.org"
          target="_blank"
          rel="noopener noreferrer"
        >
          Learn React
        </AppLink>
        <AppLink
          variant="onDark"
          href="https://tanstack.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          Learn TanStack
        </AppLink>
        <AppLink variant="onDark" to="/profile/me">
          Profile
        </AppLink>
      </header>
    </div>
  )
}
