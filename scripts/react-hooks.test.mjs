import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import test from 'node:test'
import { ESLint } from 'eslint'

const levels = {
  'react-hooks/rules-of-hooks': 2,
  'react-hooks/exhaustive-deps': 2,
  'react-hooks/immutability': 2,
  'react-hooks/purity': 2,
  'react-hooks/refs': 2,
  'react-hooks/set-state-in-render': 2,
  'react-hooks/set-state-in-effect': 2,
  'react-hooks/static-components': 2,
  'react-hooks/globals': 2,
  'react-hooks/error-boundaries': 2,
  'react-hooks/use-memo': 2,
  'react-hooks/void-use-memo': 2,
  'react-hooks/preserve-manual-memoization': 1,
  'react-hooks/incompatible-library': 1,
  'react-hooks/unsupported-syntax': 1,
  'react-hooks/config': 0,
  'react-hooks/gating': 0,
}

const page = 'src/pages/profile-me/ui/ProfileMePage.tsx'
const isReactRule = (id) => id.startsWith('react-hooks/')
const eslint = new ESLint({ ruleFilter: ({ ruleId }) => isReactRule(ruleId) })

function checkConfig(path, expected) {
  test(`${path} — итоговые уровни React Hooks`, async () => {
    assert.ok((await stat(path)).isFile())
    assert.equal(await eslint.isPathIgnored(path), false)
    const config = await eslint.calculateConfigForFile(path)
    assert.ok(config)
    const actual = Object.entries(config.rules)
      .filter(([id]) => isReactRule(id))
      .map(([id, [severity]]) => [id, severity])
    assert.deepEqual(Object.fromEntries(actual), expected)
  })
}

checkConfig(page, levels)
checkConfig('src/shared/lib/theme/theme.ts', levels)
checkConfig('src/shared/ui/button/Button.test.tsx', levels)
checkConfig('src/shared/ui/button/Button.stories.tsx', {
  ...levels,
  'react-hooks/rules-of-hooks': 0,
})

test('ESLint пропускает сгенерированное дерево маршрутов целиком', async () => {
  const path = 'src/routeTree.gen.ts'
  assert.ok((await stat(path)).isFile())
  assert.equal(await eslint.isPathIgnored(path), true)
})

async function lint(code) {
  assert.equal(await eslint.isPathIgnored(page), false)
  const results = await eslint.lintText(code, { filePath: page })
  assert.equal(results.length, 1)
  const [result] = results
  assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages))
  assert.deepEqual(result.suppressedMessages, [])
  for (const { ruleId } of result.messages) {
    assert.ok(ruleId && isReactRule(ruleId), JSON.stringify(result.messages))
  }
  return result.messages
}

function check(ruleId, invalid, fixed) {
  test(`${ruleId} — нарушение и исправление`, async () => {
    const messages = await lint(invalid)
    assert.ok(
      messages.some((m) => m.ruleId === ruleId && m.severity === levels[ruleId]),
      JSON.stringify(messages.map(({ ruleId, severity }) => ({ ruleId, severity }))),
    )
    assert.deepEqual(await lint(fixed), [])
  })
}

check(
  'react-hooks/rules-of-hooks',
  `import { useState } from 'react'
  export function Panel({ hidden }: { hidden: boolean }) {
    if (hidden) return null
    const [name] = useState('')
    return <p>{name}</p>
  }`,
  `import { useState } from 'react'
  export function Panel({ hidden }: { hidden: boolean }) {
    const [name] = useState('')
    if (hidden) return null
    return <p>{name}</p>
  }`,
)

check(
  'react-hooks/exhaustive-deps',
  `import { useEffect } from 'react'
  export function Profile({ id }: { id: string }) {
    useEffect(() => { document.title = id }, [])
    return <p>{id}</p>
  }`,
  `import { useEffect } from 'react'
  export function Profile({ id }: { id: string }) {
    useEffect(() => { document.title = id }, [id])
    return <p>{id}</p>
  }`,
)

check(
  'react-hooks/immutability',
  `export function Profile({ user }: { user: { name: string } }) {
    user.name = user.name.trim()
    return <p>{user.name}</p>
  }`,
  `export function Profile({ user }: { user: { name: string } }) {
    return <p>{user.name.trim()}</p>
  }`,
)

check(
  'react-hooks/purity',
  `export function Menu() {
    const id = 'menu-' + Math.random()
    return <nav id={id} />
  }`,
  `import { useId } from 'react'
  export function Menu() {
    const id = useId()
    return <nav id={id} />
  }`,
)

check(
  'react-hooks/refs',
  `import { useRef } from 'react'
  export function Counter() {
    const count = useRef(0)
    return <p>{count.current}</p>
  }`,
  `import { useState } from 'react'
  export function Counter() {
    const [count] = useState(0)
    return <p>{count}</p>
  }`,
)

check(
  'react-hooks/set-state-in-render',
  `import { useState } from 'react'
  export function Menu() {
    const [open, setOpen] = useState(false)
    setOpen(true)
    return <button aria-expanded={open}>Open</button>
  }`,
  `import { useState } from 'react'
  export function Menu() {
    const [open, setOpen] = useState(false)
    return <button aria-expanded={open} onClick={() => setOpen(true)}>Open</button>
  }`,
)

check(
  'react-hooks/set-state-in-effect',
  `import { useEffect, useState } from 'react'
  export function Profile({ name }: { name: string }) {
    const [displayName, setDisplayName] = useState('')
    useEffect(() => { setDisplayName(name.trim()) }, [name])
    return <p>{displayName}</p>
  }`,
  `export function Profile({ name }: { name: string }) {
    return <p>{name.trim()}</p>
  }`,
)

check(
  'react-hooks/static-components',
  `import { Textarea } from '@/shared/ui/textarea'
  export function ProfileMePage() {
    function About() { return <Textarea aria-label="О себе" /> }
    return <About />
  }`,
  `import { Textarea } from '@/shared/ui/textarea'
  function About() { return <Textarea aria-label="О себе" /> }
  export function ProfileMePage() {
    return <About />
  }`,
)

check(
  'react-hooks/globals',
  `let count = 0
  export function Counter() {
    count = count + 1
    return <p>{count}</p>
  }`,
  `import { useState } from 'react'
  export function Counter() {
    const [count, setCount] = useState(0)
    return <button onClick={() => setCount(n => n + 1)}>{count}</button>
  }`,
)

check(
  'react-hooks/error-boundaries',
  `function Child() { return <p /> }
  export function Parent() {
    try { return <Child /> } catch { return <p>Error</p> }
  }`,
  `function Child() { return <p /> }
  export function Parent() { return <Child /> }`,
)

const memo = `import { useMemo } from 'react'
  export function Profile({ name }: { name: string }) {`
const syncName = `${memo}
    const label = useMemo(() => name.trim(), [name])
    return <p>{label}</p>
  }`

check(
  'react-hooks/use-memo',
  `${memo}
    const label = useMemo(async () => name.trim(), [name])
    return <p>{String(label)}</p>
  }`,
  syncName,
)

check(
  'react-hooks/void-use-memo',
  `${memo}
    const label = useMemo(() => { name.trim() }, [name])
    return <p>{String(label)}</p>
  }`,
  syncName,
)

check(
  'react-hooks/preserve-manual-memoization',
  `import { useMemo } from 'react'
  export function Profile({ user }: { user: { name: string } }) {
    const label = useMemo(() => user.name.trim(), [user?.name])
    return <p>{label}</p>
  }`,
  `import { useMemo } from 'react'
  export function Profile({ user }: { user: { name: string } }) {
    const label = useMemo(() => user.name.trim(), [user.name])
    return <p>{label}</p>
  }`,
)

// Импорт существует только в строке для анализатора. Модуль не загружается.
check(
  'react-hooks/incompatible-library',
  `import { useReactTable } from '@tanstack/react-table'
  export function Summary() {
    const table = useReactTable({ data: [], columns: [] })
    return <p>{table.getRowModel().rows.length}</p>
  }`,
  `export function Summary({ rowCount }: { rowCount: number }) {
    return <p>{rowCount}</p>
  }`,
)

check(
  'react-hooks/unsupported-syntax',
  `export function Profile({ name }: { name: string }) {
    class User { name = '' }
    const user: User = { name }
    return <p>{user.name}</p>
  }`,
  `class User { name = '' }
  export function Profile({ name }: { name: string }) {
    const user: User = { name }
    return <p>{user.name}</p>
  }`,
)
