import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { ESLint } from 'eslint'
import ts from 'typescript'

import { permissions } from '../eslint/query-imports.js'

const boundary = 'boundaries/dependencies'
const imports = 'no-restricted-imports'
const query = 'project/query-imports'
const globals = 'no-restricted-globals'

// Проверяем конфигурацию проекта на мини-примерах без привязки текста к программе TypeScript.
const eslint = new ESLint({
  overrideConfig: { languageOptions: { parserOptions: { project: false } } },
  ruleFilter: ({ ruleId }) => [boundary, imports, globals, query].includes(ruleId),
})

const page = 'src/pages/profile-me/ui/ProfileMePage.tsx'
const main = 'src/main.tsx'
const setup = 'src/test/setup.ts'
const appTest = 'src/test/msw-query.error.test.tsx'
const api = 'src/shared/api'
const msw = `${api}/msw`
const wrapper = `${api}/reactQuery.ts`
const provider = 'src/app/providers/QueryProvider.tsx'
const retry = 'src/app/providers/router/RouteErrorBoundary.tsx'
const guard = 'src/shared/ui/blocks/page-query-guard/PageQueryGuard.tsx'

// ESLint ловит лишний импорт. Обратная проверка не даёт оставить лишнее разрешение.
test('каждое разрешение Query обосновано и совпадает с импортами своего файла', () => {
  const seen = new Set()
  for (const { files, source, values = [], types = [], reason } of permissions) {
    assert.ok(reason?.trim(), `Нет обоснования для ${files.join(', ')}`)
    assert.ok(files.length && (values.length || types.length), 'Пустое разрешение Query')
    for (const file of files) {
      const key = `${file} → ${source}`
      assert.ok(!seen.has(key), `Повторное разрешение ${key}`)
      seen.add(key)
      const tree = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest)
      const actual = { values: new Set(), types: new Set() }
      for (const statement of tree.statements) {
        if (!ts.isImportDeclaration(statement) || statement.moduleSpecifier.text !== source)
          continue
        const clause = statement.importClause
        if (!clause?.namedBindings || !ts.isNamedImports(clause.namedBindings)) continue
        for (const name of clause.namedBindings.elements) {
          const names = clause.isTypeOnly || name.isTypeOnly ? actual.types : actual.values
          names.add((name.propertyName ?? name.name).text)
        }
      }
      assert.deepEqual(actual, { values: new Set(values), types: new Set(types) }, key)
    }
  }
})

const cases = [
  [page, "import { endpoints } from '@/shared/api'"],
  [page, "import { useApiQuery, useApiMutation } from '@/shared/api/reactQuery'"],
  [page, "import { useApiQuery } from '../../../shared/api/reactQuery'"],
  [page, "import { request } from '@/shared/api/request'", boundary],
  [page, "import { httpClient } from '../../../shared/api/httpClient'", boundary],
  [page, "export { attachInterceptors } from '@/shared/api/interceptors'", boundary],
  [page, "void import('@/shared/api/endpoints')", boundary],
  [page, "import type { Endpoint } from '@/shared/api/endpoint'", boundary],
  [page, "import { initApi } from '@/shared/api/init'", boundary],
  [main, "import { initApi } from '@/shared/api/init'"],
  [setup, "import { initApi } from '@/shared/api/init'"],
  [appTest, "import { initApi } from '@/shared/api/init'", boundary],
  [page, "void import('@/shared/api/msw')", boundary],
  [main, "void import('@/shared/api/msw')"],
  [appTest, "import '@/shared/api/msw'", boundary],
  [main, "import '@/shared/api/msw/testing'", boundary],
  [main, "void import('msw/node')", boundary],
  [setup, "import '@/shared/api/msw/testing'"],
  [setup, "import { setupServer } from 'msw/node'", boundary],
  [appTest, "import '@/shared/api/msw/testing'"],
  [appTest, "import '@/shared/api/msw/server'", boundary],
  [appTest, "import { server } from '../shared/api/msw/server'", boundary],
  [appTest, "import { HttpResponse } from 'msw/http'"],
  [`${api}/__tests__/scenarios.msw.test.ts`, "import { resetMockConfig } from '../msw/mockConfig'"],
  [`${api}/__tests__/users.msw.test.ts`, "import { server } from '../msw/testing'"],
  [`${msw}/index.ts`, "export { startMsw } from './start'"],
  [`${msw}/start.ts`, "void import('virtual:msw')"],
  [`${msw}/start.ts`, "import { handlers } from './handlers'"],
  [`${msw}/handlers.ts`, "import { endpoints } from '../endpoints'"],
  [`${msw}/handlers.ts`, "import { HttpResponse } from 'msw/http'"],
  [`${msw}/testing.ts`, "export { server } from './server'"],
  [`${msw}/server.ts`, "import { setupServer } from 'msw/node'"],
  [`${msw}/server.ts`, "import { handlers } from './handlers'"],

  // Синтетические примеры запрещённых зависимостей от тестового сервера.
  [`${api}/reactQuery.ts`, "import { server } from './msw/testing'", boundary],
  [`${api}/reactQuery.ts`, "void import('./msw/server')", boundary],
  [`${api}/reactQuery.ts`, "import { setupServer } from 'msw/node'", boundary],
  [`${api}/request.ts`, "void import('@/shared/api/msw/testing')", boundary],
  [`${api}/request.ts`, "import { server } from './msw/server'", boundary],
  [`${api}/request.ts`, "void import('msw/node')", boundary],
  [`${api}/index.ts`, "export { server } from './msw/testing'", boundary],
  [`${api}/index.ts`, "export { server } from './msw/server'", boundary],
  [`${api}/index.ts`, "export { setupServer } from 'msw/node'", boundary],
  [`${msw}/index.ts`, "export * from './testing'", boundary],
  [`${msw}/index.ts`, "export { server } from './server'", boundary],
  [`${msw}/index.ts`, "export * from 'msw/node'", boundary],
  [`${msw}/start.ts`, "void import('./testing')", boundary],
  [`${msw}/start.ts`, "void import('./server')", boundary],
  [`${msw}/start.ts`, "void import('msw/node')", boundary],
  [`${msw}/handlers.ts`, "import { server } from '@/shared/api/msw/testing'", boundary],
  [`${msw}/handlers.ts`, "import { server } from './server'", boundary],
  [`${msw}/handlers.ts`, "import type { server } from './server'", boundary],
  [`${msw}/handlers.ts`, "import { setupServer } from 'msw/node'", boundary],
  [`${msw}/testing.ts`, "export { setupServer } from 'msw/node'", boundary],

  [`${api}/reactQuery.ts`, "import { request } from './request'"],
  [`${api}/reactQuery.ts`, "import { httpClient } from './httpClient'", boundary],
  [`${api}/index.ts`, "export { request } from './request'", boundary],
  [`${api}/request.ts`, "import { httpClient } from './httpClient'"],
  [`${api}/request.ts`, "import { attachInterceptors } from './interceptors'", boundary],
  [`${api}/init.ts`, "import { httpClient } from './httpClient'"],
  [`${api}/init.ts`, "import { attachInterceptors } from './interceptors'"],
  [`${msw}/handlers.ts`, "import { request } from '../request'", boundary],
  [`${msw}/handlers.ts`, "import { initApi } from '../init'", boundary],
  [`${api}/__tests__/users.msw.test.ts`, "import { request } from '../request'"],
  [`${api}/httpClient.ts`, "import axios from 'axios'"],
  [`${api}/reactQuery.ts`, "import axios from 'axios'", boundary],
  [`${api}/request.ts`, "import axios from 'axios'", boundary],
  [page, "import axios from 'axios'", boundary],
  [page, "void import('axios')", boundary],
  [wrapper, "import { useQuery as read, useMutation, type QueryKey } from '@tanstack/react-query'"],
  [wrapper, "import { useQuery, useQueryClient } from '@tanstack/react-query'", query],
  [wrapper, "export { useQuery } from '@tanstack/react-query'", query],
  [wrapper, "import { useQuery as read } from '@tanstack/react-query'; export { read }", query],
  [
    wrapper,
    "import { useMutation } from '@tanstack/react-query'; export default useMutation",
    query,
  ],
  [wrapper, "import type { useQuery } from '@tanstack/react-query'", query],
  [wrapper, "import { useQuery } from '@tanstack/react-query-devtools'", query],
  [wrapper, "import * as query from '@tanstack/react-query'", query],
  [wrapper, "import '@tanstack/react-query'", query],
  [wrapper, "void import('@tanstack/react-query')", query],
  [wrapper, "import { useQuery } from '@tanstack/react-query/build/modern'", query],
  [page, "import { useQuery as query } from '@tanstack/react-query'", query],
  [page, "import { useMutation } from '@tanstack/react-query'", query],
  [page, "import { useQueryClient, QueryClientProvider } from '@tanstack/react-query'", query],
  [page, "import { useSuspenseQuery } from '@tanstack/react-query'", query],
  [page, "import type { QueryKey } from '@tanstack/react-query'", query],
  [page, "type Key = import('@tanstack/react-query').QueryKey", query],
  [page, "export * from '@tanstack/react-query'", query],
  [page, "export type { QueryKey } from '@tanstack/react-query'", query],
  [page, "import q from '@tanstack/react-query'", query],
  [page, "import {} from '@tanstack/react-query'", query],
  [page, 'void import(`@tanstack/react-query`)', query],
  [page, "const q = require('@tanstack/react-query')", query],
  [page, "import q = require('@tanstack/react-query')", query],
  [page, "import { QueryClient } from '@tanstack/query-core'", query],
  [page, "import { QueryDevtools } from '@tanstack/query-devtools'", query],
  [page, "import { Link } from '@tanstack/react-router'"],
  [page, "import { apiQueryKey, useApiQuery } from '@/shared/api/reactQuery'"],
  [provider, "import { ReactQueryDevtools } from '@tanstack/react-query-devtools'"],
  [page, "import { ReactQueryDevtools } from '@tanstack/react-query-devtools'", query],
  [provider, "import { QueryClientProvider } from '@tanstack/react-query'"],
  [provider, "import { QueryClient } from '@tanstack/react-query'", query],
  [provider, "import { queryClient } from './queryClient'"],
  [retry, "import { queryClient } from '../queryClient'", boundary],
  [main, "import { queryClient } from '@/app/providers/queryClient'", boundary],
  [retry, "import { useQueryClient } from '@tanstack/react-query'"],
  [retry, "import { useQuery } from '@tanstack/react-query'", query],
  [guard, "import type { QueryKey, UseQueryResult } from '@tanstack/react-query'"],
  [guard, "import { QueryKey } from '@tanstack/react-query'", query],
  [
    guard,
    "import type { QueryKey as Key } from '@tanstack/react-query'; export type { Key }",
    query,
  ],
  [guard, "import { useQueryClient } from '@tanstack/react-query'", query],
  [appTest, "import { QueryClient, QueryClientProvider } from '@tanstack/react-query'"],
  [appTest, "import { useQueryClient } from '@tanstack/react-query'", query],
  [
    'src/test/msw-mutation.invalidate.test.tsx',
    "import { useQueryClient } from '@tanstack/react-query'",
  ],
  ['src/test/new.test.tsx', "import { QueryClient } from '@tanstack/react-query'", query],
  ['src/stories/Actions.stories.tsx', "import { useQuery } from '@tanstack/react-query'", query],
  ['src/shared/lib/demo/demo.mjs', "import { useQuery } from '@tanstack/react-query'", query],
  ['src/shared/lib/demo/demo.cjs', "require('@tanstack/react-query')", query],
  [page, "fetch('/api')", globals],
  [page, "window.fetch('/api')", globals],
  [page, "globalThis.fetch('/api')", globals],
]

for (const [filePath, code, rule] of cases) {
  test(`${filePath} — ${code}`, async () => {
    const [result] = await eslint.lintText(code, { filePath })
    assert.deepEqual(
      result.messages.map(({ ruleId, severity }) => [ruleId, severity]),
      rule ? [[rule, 2]] : [],
      result.messages.map(({ message }) => message).join('\n'),
    )
  })
}
