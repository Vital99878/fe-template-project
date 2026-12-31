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
    [restricted, 'no-restricted-globals'].includes(ruleId),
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
    if (hint) assert.match(result.messages[0].message, hint)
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
  for (const dir of directories) rmdirSync(dir)
})
function fixture(path, code = 'export {}\n') {
  const dir = posix.dirname(path)
  if (mkdirSync(dir, { recursive: true })) directories.push(dir)
  writeFileSync(path, code, { flag: 'wx' })
  files.push(path)
}
fixture(`src/entities/${id}/index.ts`)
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

// Порядок столбцов совпадает с массивом targets. Диагональ — тот же слайс.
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
  [page, [false, true, true, true, true, true]],
  [header, [false, false, true, true, true, true]],
  [feature, [false, false, false, true, true, true]],
  [`src/entities/${id}/model/value.ts`, [false, false, false, false, true, true]],
  ['src/shared/lib/cx.ts', [false, false, false, false, false, true]],
]

function paths(from, target) {
  const relative = posix.relative(posix.dirname(from), `src/${target}`) || '.'
  return [`@/${target}`, relative.startsWith('.') ? relative : `./${relative}`]
}

for (const [from, allowed] of matrix) {
  targets.forEach((target, column) => {
    for (const source of paths(from, target)) {
      check(from, `import '${source}'`, allowed[column] ? undefined : dependency)
    }
  })
}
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
  [page, "import { Button } from '@/shared/ui/button/Button'", restricted],
  [page, "import { ThemeSwitch } from '@/features/theme-switch/ThemeSwitch'", restricted],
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
  [page, "import { useQueryClient } from '@tanstack/react-query'"],
])
  check(from, code, rule)
