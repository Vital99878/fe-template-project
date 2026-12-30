import assert from 'node:assert/strict'
import test from 'node:test'
import { ESLint } from 'eslint'

const boundary = 'boundaries/dependencies'
const imports = 'no-restricted-imports'
const globals = 'no-restricted-globals'

// Проверяем конфигурацию проекта на мини-примерах без привязки текста к программе TypeScript.
const eslint = new ESLint({
  overrideConfig: { languageOptions: { parserOptions: { project: false } } },
  ruleFilter: ({ ruleId }) => [boundary, imports, globals].includes(ruleId),
})

const page = 'src/pages/profile-me/ui/ProfileMePage.tsx'
const main = 'src/main.tsx'
const setup = 'src/test/setup.ts'
const appTest = 'src/test/msw-query.error.test.tsx'
const api = 'src/shared/api'
const msw = `${api}/msw`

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
  [`${api}/reactQuery.ts`, "import { useQuery, useMutation } from '@tanstack/react-query'"],
  [page, "import { useQuery as query } from '@tanstack/react-query'", imports],
  [page, "import { useMutation } from '@tanstack/react-query'", imports],
  [page, "import { useQueryClient, QueryClientProvider } from '@tanstack/react-query'"],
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
