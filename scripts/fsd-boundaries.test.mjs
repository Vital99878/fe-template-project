import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdirSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { posix, resolve, sep } from 'node:path'
import test, { after } from 'node:test'
import { ESLint } from 'eslint'
import { resolve as resolveImport } from 'eslint-import-resolver-typescript'

const dependency = 'boundaries/dependencies'
const unknownFile = 'boundaries/no-unknown-files'
const unknownTarget = 'boundaries/no-unknown-dependencies'
const structure = 'no-restricted-syntax'
const restricted = 'no-restricted-imports'

const eslint = new ESLint({
  overrideConfig: { languageOptions: { parserOptions: { project: false } } },
  ruleFilter: ({ ruleId }) =>
    ruleId.startsWith('boundaries/') ||
    ruleId === structure ||
    [restricted, 'no-restricted-globals', 'project/query-imports'].includes(ruleId),
})

// В памяти меняется только потребитель. Каждая цель, кроме виртуального модуля Vite,
// должна существовать и разрешаться тем же резолвером, что указан в конфиге проекта.
function check(filePath, code, rule, hint) {
  test(`${filePath} — ${code}`, async () => {
    const config = await eslint.calculateConfigForFile(filePath)
    assert.equal(config?.rules[dependency]?.[0], 2, 'Файл вне области архитектурных правил')
    const source = code.match(/'([^']+)'/)?.[1]
    if (source && source !== 'virtual:msw') {
      const options = config.settings['import/resolver'].typescript
      const result = resolveImport(source, resolve(filePath), options)
      assert.ok(result.found && result.path, `Не разрешён импорт ${source}`)
      if (source.startsWith('@/') || source.startsWith('.')) {
        assert.ok(result.path.startsWith(resolve('src') + sep), result.path)
      }
    }

    const [result] = await eslint.lintText(code, { filePath })
    assert.deepEqual(
      result.messages.map(({ ruleId, severity, line }) => [ruleId, severity, line]),
      rule ? [[rule, 2, 1]] : [],
      result.messages.map(({ ruleId, message }) => `${ruleId}: ${message}`).join('\n'),
    )
    if (typeof hint === 'string') {
      const { message } = result.messages[0]
      assert.ok(message.includes(source) && message.includes(hint), message)
    } else if (hint) assert.match(result.messages[0].message, hint)
  })
}

const page = 'src/pages/profile-me/ui/ProfileMePage.tsx'
const feature = 'src/features/theme-switch/ThemeSwitch.tsx'
const button = 'src/shared/ui/button/Button.tsx'
const header = 'src/widgets/header/Header.tsx'
const api = 'src/shared/api'

test('ESLint исключает только корневое дерево маршрутов TanStack', async () => {
  assert.equal(await eslint.isPathIgnored('src/routeTree.gen.ts'), true)
  assert.equal(await eslint.isPathIgnored('src/something/routeTree.gen.ts'), false)
})
check('src/something/routeTree.gen.ts', '', unknownFile)
check('src/features/auth/helpers/empty.ts', '', structure, /__tests__/)
check('src/features/auth/lib/empty.ts', '')

for (const path of [
  feature,
  header,
  'src/pages/profile-me/ui/form/fields/Name.tsx',
  'src/features/sign-in/index.ts',
  'src/features/sign-in/__tests__/submit.test.ts',
  'src/features/ui-kit/index.ts',
  'src/pages/model-list/ui/Models.tsx',
  'src/features/sign-in/ui/Actions.stories.tsx',
  'src/entities/user/model/logic/useName.ts',
  'src/widgets/top-bar/lib/LocalTools/index.js',
  'src/pages/user-2/config/routes.jsx',
  'src/features/cart/api/types.ts',
  'src/features/cart/ui/parts/helpers/x.spec.ts',
  'src/shared/config/env.ts',
  'src/shared/lib/theme/index.ts',
  'src/main.tsx',
  'src/app/providers/QueryProvider.tsx',
  'src/test/setup.ts',
  'src/app.test.tsx',
  'src/stories/foundations/Guide.tsx',
])
  check(path, 'export {}')

for (const path of [
  'src/something/x.ts',
  'src/something/x.test.ts',
  'src/something/x.stories.tsx',
  'src/something/__tests__/x.ts',
  'src/services/api.js',
  'src/helpers/x.jsx',
  'src/mocks/x.ts',
  'src/components/Header.tsx',
  'src/extra.ts',
  'src/extra.test.tsx',
  'src/other/src/features/auth/index.ts',
  'src/features/index.ts',
  'src/pages/page.tsx',
  'src/entities/index.ts',
  'src/widgets/index.ts',
])
  check(path, 'export {}', unknownFile)

for (const name of ['ui', 'model', 'api', 'lib', 'config']) {
  check(`src/features/${name}/index.ts`, 'export {}', unknownFile)
}

for (const path of [
  'features/BadName/x.ts',
  'widgets/bad_name/ui/x.ts',
  'pages/bad--name/x.js',
  'entities/MyUser/model/x.jsx',
]) {
  check(`src/${path}`, 'export {}', structure, /kebab-case/)
}
for (const path of [
  'features/auth/helpers/x.ts',
  'features/auth/ui2/x.ts',
  'widgets/header/mocks/x.js',
  'entities/user/services/deep/x.jsx',
  'pages/home/other/x.test.ts',
  'features/auth/utils/x.stories.tsx',
  'shared/mocks/x.ts',
  'shared/helpers/x.ts',
  'shared/services/x.ts',
  'shared/utils/x.ts',
  'shared/index.ts',
])
  check(`src/${path}`, 'export {}', structure, path.startsWith('shared/') ? /shared/ : /__tests__/)

// Уникальные цели для отсутствующей сущности и неизвестного компонента.
// Убираем только созданные нами файлы и каталоги, без рекурсивного удаления.
const id = `fsd-${randomUUID()}`
const files = []
const directories = []
after(() => {
  for (const path of files) unlinkSync(path)
  for (const dir of directories.reverse()) rmdirSync(dir)
})
function fixture(path, code = 'export {}\n') {
  const dir = posix.dirname(path)
  if (mkdirSync(dir, { recursive: true })) directories.push(dir)
  writeFileSync(path, code, { flag: 'wx' })
  files.push(path)
}
fixture(`src/entities/${id}/index.ts`)
fixture(`src/entities/${id}/item.ts`)
fixture(`src/entities/${id}/model/index.ts`)
fixture(`src/entities/${id}/style.css`, '.label {}\n')
fixture(`src/components/${id}.ts`)
check(`src/entities/${id}/Item.tsx`, "import './style.css'")

// lintText с project: false не выявляет ошибки подключения JS к проекту TypeScript.
for (const [name, code] of [
  ['load.js', "import '@/pages/profile-me'\n"],
  ['View.jsx', "import '@/pages/profile-me'\nexport const View = () => <div />\n"],
]) {
  const file = `src/entities/${id}/${name}`
  fixture(file, code)
  test(`ESLint без переопределений — ${name}`, async () => {
    const [result] = await new ESLint().lintFiles([file])
    assert.deepEqual(
      result.messages.map(({ ruleId, severity }) => [ruleId, severity]),
      [[dependency, 2]],
    )
  })
}

// Внешняя цель — публичный вход. На диагонали берём соседний файл, без возврата в индекс.
const targets = [
  'app/App',
  'pages/profile-me',
  'widgets/header',
  'features/theme-switch',
  `entities/${id}`,
  'shared/ui/button',
]
const matrix = [
  ['src/app/providers/QueryProvider.tsx', [true, true, true, true, true, true]],
  [
    'src/pages/profile-me/ui/Form.tsx',
    [false, true, true, true, true, true],
    'pages/profile-me/ui/ProfileMePage',
  ],
  [
    'src/widgets/header/ui/Menu.tsx',
    [false, false, true, true, true, true],
    'widgets/header/Header',
  ],
  [
    'src/features/theme-switch/ui/Mode.tsx',
    [false, false, false, true, true, true],
    'features/theme-switch/ThemeSwitch',
  ],
  [
    `src/entities/${id}/model/value.ts`,
    [false, false, false, false, true, true],
    `entities/${id}/item`,
  ],
  ['src/shared/lib/cx.ts', [false, false, false, false, false, true]],
]

function paths(from, target) {
  const relative = posix.relative(posix.dirname(from), `src/${target}`) || '.'
  return [`@/${target}`, relative.startsWith('.') ? relative : `./${relative}`]
}

matrix.forEach(([from, allowed, local], row) => {
  targets.forEach((target, column) => {
    for (const source of paths(from, column === row && local ? local : target)) {
      check(from, `import '${source}'`, allowed[column] ? undefined : dependency)
    }
  })
})
for (const target of targets.slice(1, 5)) {
  const from = `src/${target.split('/')[0]}/neighbor/ui/view.tsx`
  for (const source of paths(from, target)) check(from, `import '${source}'`, dependency)
}
for (const source of paths(button, 'features/theme-switch')) {
  check(button, `import type { ThemeSwitch } from '${source}'`, dependency)
  check(button, `export { ThemeSwitch } from '${source}'`, dependency)
  check(button, `void import('${source}')`, dependency)
}
for (const source of paths(page, `components/${id}`))
  check(page, `import '${source}'`, unknownTarget)

for (const [from, code, rule] of [
  ['src/main.tsx', "import { App } from '@/app/App'"],
  ['src/app/router/router.ts', "import { routeTree } from '@/routeTree.gen'"],
  ['src/routes/profile/me.tsx', "import { ProfileMePage } from '@/pages/profile-me'"],
  ['src/routes/__root.tsx', "import { Header } from '@/widgets/header'"],
  ['src/routes/index.tsx', "import logo from '../logo.svg'"],
  ['src/main.tsx', "import './app/styles/index.css'"],
  [page, "import '@/routes/__root'", dependency],
  [feature, "import '@/main'", dependency],
  [button, "import '@/routeTree.gen'", dependency],
  [page, "import '@/app/styles/index.css'", dependency],
  [header, "import { ThemeSwitch } from '@/features/theme-switch'"],
  [feature, "import { useTheme } from '@/shared/lib/theme'"],
  ['src/features/auth/ui/sub/forms/Field.tsx', "import '@/pages/profile-me'", dependency],
  ['src/features/auth/ui/sub/forms/Field.test.tsx', "import '@/features/theme-switch'", dependency],
  ['src/features/auth/Login.stories.tsx', "import '@/features/theme-switch'", dependency],
  ['src/features/auth/ui/src/shared/View.tsx', "import '@/pages/profile-me'", dependency],
  ['src/features/ui-kit/index.ts', "import '@/features/theme-switch'", dependency],
  [button, "import { Spinner } from '@/shared/ui/spinner'"],
  [button, "import { buttonClasses } from './buttonClasses'"],
  ['src/shared/lib/errors/toAppError.ts', "import { normalizeError } from '@/shared/api'"],
  [
    'src/shared/ui/blocks/page-query-guard/PageQueryGuard.tsx',
    "import type { AppError } from '@/shared/api'",
  ],
  [page, "import { ThemeSwitch } from '@/features/theme-switch/ThemeSwitch'", dependency],
  [page, "import { useState } from 'react'"],
  ['src/app.test.tsx', "import { App } from '@/app/App'"],
  ['src/app.test.tsx', "import '@/test/setup'"],
  ['src/app.test.tsx', "import '@/shared/api/msw/testing'"],
  ['src/app/providers/theme/ThemeProvider.test.tsx', "import '@/test/setup'"],
  ['src/stories/foundations/colorRoles.test.ts', "import './colorRoles'"],
  ['src/stories/Actions.stories.tsx', "import { Button } from '@/shared/ui/button'"],
  ['src/shared/ui/button/Button.stories.tsx', "import { Button } from './Button'"],
  ['src/shared/ui/button/Button.test.tsx', "import { Button } from './Button'"],
  [page, "import '@/test/setup'", dependency],
  ['src/main.tsx', "import './app.test'", dependency],
  [page, "import '@/stories/foundations/Guide'", dependency],
  [button, "import './Button.test'", dependency],
  [button, "void import('./Button.stories')", dependency],
  ['src/stories/Actions.stories.tsx', "import '@/test/setup'", dependency],
  [feature, "import '@/app.test'", dependency],
  [feature, "import '@/shared/api/msw'", dependency],
  [feature, "void import('virtual:msw')", dependency],
  [`${api}/reactQuery.ts`, "import './msw'", dependency],
  [`${api}/index.ts`, "import './__tests__/contract.types'", dependency],
  [page, "import { request } from '@/shared/api/request'", dependency],
  [button, "import '../../api/request'", dependency],
  [`${api}/reactQuery.ts`, "import './msw/testing'", dependency],
  [feature, "import '@/shared/api/msw/testing'", dependency],
  [feature, "import type { JsonBodyType } from 'msw'", dependency],
  [feature, "import { http } from 'msw/http'", dependency],
  [page, "void import('msw/utils/delay')", dependency],
  [`${api}/reactQuery.ts`, "import 'msw/http'", dependency],
  [`${api}/msw/start.ts`, "void import('virtual:msw')"],
  [`${api}/msw/handlers.ts`, "import { http } from 'msw/http'"],
  ['src/test/setup.ts', "import { server } from '@/shared/api/msw/testing'"],
  ['src/features/auth/__tests__/login.ts', "import 'msw/http'"],
  ['src/features/auth/login.spec.ts', "import '@/shared/api/msw/testing'"],
  ['src/features/auth/login.test.ts', "import 'msw/node'", dependency],
  [`${api}/__tests__/contract.test.ts`, "import 'msw/node'", dependency],
  [`${api}/msw/handlers.ts`, "import 'msw/node'", dependency],
  [page, "import { endpoints } from '@/shared/api'"],
  [page, "import { apiQueryKey, useApiMutation, useApiQuery } from '@/shared/api/reactQuery'"],
  [page, "import { useQueryClient } from '@tanstack/react-query'", 'project/query-imports'],
])
  check(from, code, rule)

// Одинаковая граница для всех способов записать статически известную зависимость.
for (const [consumer, owner, internal, value, type] of [
  [page, 'shared/ui/button', 'Button', 'Button', 'Button'],
  [page, 'shared/lib/theme', 'theme', 'useTheme', 'ThemeMode'],
  ['src/routes/__root.tsx', 'widgets/header', 'Header', 'Header', 'Header'],
  [
    'src/routes/profile/me.tsx',
    'pages/profile-me',
    'ui/ProfileMePage',
    'ProfileMePage',
    'ProfileMePage',
  ],
  [header, 'features/theme-switch', 'ThemeSwitch', 'ThemeSwitch', 'ThemeSwitch'],
  [page, 'shared/ui/blocks', 'error-screen/ErrorScreen', 'ErrorScreen', 'ErrorScreen'],
]) {
  for (const [target, rule] of [[owner], [`${owner}/${internal}`, dependency]]) {
    for (const source of paths(consumer, target)) {
      for (const code of [
        `import { ${value} } from '${source}'`,
        `export { ${value} } from '${source}'`,
        `import type { ${type} } from '${source}'`,
        `void import('${source}')`,
      ])
        check(consumer, code, rule, rule && `@/${owner}`)
    }
  }
}

for (const [file, owner, impl] of [
  [page, 'pages/profile-me', './ui/ProfileMePage'],
  [header, 'widgets/header', './Header'],
  [feature, 'features/theme-switch', './ThemeSwitch'],
  [`src/entities/${id}/item.ts`, `entities/${id}`, './item'],
  [button, 'shared/ui/button', './Button'],
  ['src/shared/lib/theme/theme.ts', 'shared/lib/theme', './theme'],
  [
    'src/shared/ui/blocks/error-screen/ErrorScreen.tsx',
    'shared/ui/blocks',
    './error-screen/ErrorScreen',
  ],
]) {
  check(`src/${owner}/index.ts`, `export * from '${impl}'`)
  for (const source of paths(file, owner)) {
    check(file, `import '${source}'`, dependency, /собственн/)
    check(file, `void import('${source}/index')`, dependency, /собственн/)
  }
}

for (const [from, code, rule] of [
  [header, "import { Header } from './index'", dependency],
  [button, "import { buttonClasses } from './index.ts'", dependency],
  [button, "import { Button } from '@/shared/ui'", dependency],
  [page, "import { Button } from '@/shared/ui'"],
  [page, "import { Button } from '../../../shared/ui/button/Button.tsx'", dependency],
  [page, "export * from '@/shared/lib/theme/theme'", dependency],
  [page, "export type { ThemeMode } from '../../../shared/lib/theme/theme'", dependency],
  [page, "import '@/shared/ui/controlStyles'", dependency],
  ['src/shared/ui/input/inputClasses.ts', "import '../controlStyles'"],
  ['src/shared/ui/textarea/textareaClasses.ts', "import '../controlStyles'"],
  [button, "import '../spinner/Spinner'", dependency],
  [button, "import '@/shared/lib/cx'"],
  ['src/main.tsx', "import '@/shared/lib/reportWebVitals'"],
  ['src/stories/Actions.stories.tsx', "import '@/shared/ui/button/Button'", dependency],
  ['src/test/setup.ts', "import '@/shared/lib/errors/toAppError'", dependency],
  [
    'src/shared/ui/inline-error/InlineError.tsx',
    "import { toAppError } from '@/shared/lib/errors'",
  ],
  [
    'src/shared/ui/blocks/error-screen/ErrorScreen.tsx',
    "import '../../../lib/errors/toAppError'",
    dependency,
  ],
  ['src/shared/ui/index.ts', "export { Button } from './button'"],
  ['src/shared/ui/button/index.ts', "export { buttonClasses } from './buttonClasses'"],
  ['src/shared/ui/button/Button.tsx', "import { Spinner } from '../spinner'"],
  ['src/shared/lib/theme/theme.ts', "import '../url-state/primitives'", dependency],
  ['src/shared/lib/theme/theme.ts', "import '../url-state'"],
  ['src/shared/lib/errors/toAppError.ts', "import './index'", dependency],
  ['src/shared/api/request.ts', "import './index'", dependency],
  ['src/shared/api/msw/handlers.ts', "import './index'", dependency],
  ['src/shared/api/__tests__/contract.test.ts', "import '../index'"],
  [page, `import '@/entities/${id}/item'`, dependency],
  [page, `import '@/entities/${id}/model'`, dependency],
  [`src/entities/${id}/item.ts`, "import './model'"],
  [`src/entities/${id}/model/index.ts`, "import '../index'", dependency],
  [`src/entities/${id}/load.js`, "import '@/shared/ui/button/Button'", dependency],
  [`src/entities/${id}/View.jsx`, "void import('@/shared/lib/theme/theme')", dependency],
  [page, "import '../../../shared/ui/button'"],
  [page, "import '../../../../src/shared/ui/button'", restricted],
])
  check(from, code, rule)
