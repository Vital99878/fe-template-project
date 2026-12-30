import boundaries from 'eslint-plugin-boundaries'

const app = 'src/**/*'
const tests = ['src/**/*.{test,spec}.*', 'src/**/__tests__/**', 'src/test/**']
const api = 'src/shared/api'
const msw = `${api}/msw`
// module.source совпадает со всем пакетом msw, включая общие обработчики из msw/http.
const mswNode = { dependency: { source: 'msw/node' } }
const httpFiles = `${api}/{httpClient,interceptors,normalizeError}.ts`
const axios = { module: { source: ['axios', 'axios/**'] } }
const file = (path) => ({ file: { path } })

// Последнее совпадение побеждает. Проверяем путь после разрешения алиасов TypeScript.
const policies = [
  {
    from: file(app),
    disallow: { to: file(`${api}/**`) },
    message: 'Внутренний файл shared/api. Используйте @/shared/api или @/shared/api/reactQuery.',
  },
  {
    from: file(app),
    allow: { to: file(`${api}/{index,reactQuery}.ts`) },
  },
  {
    from: file(['src/main.tsx', 'src/test/setup.ts']),
    allow: { to: file(`${api}/init.ts`) },
  },
  {
    from: file('src/main.tsx'),
    allow: { to: file(`${msw}/index.ts`) },
  },
  {
    from: file(`${api}/**`),
    allow: { to: file(`${api}/**`) },
  },
  // Запрет должен перекрывать общее разрешение внутри shared/api.
  {
    from: file(app),
    disallow: [{ to: file(`${msw}/{testing,server}.ts`) }, mswNode],
    message: 'Сервер MSW доступен только в тестах через @/shared/api/msw/testing.',
  },
  {
    from: file(tests),
    allow: { to: file(`${msw}/testing.ts`) },
  },
  {
    from: file(`${msw}/testing.ts`),
    allow: { to: file(`${msw}/server.ts`) },
  },
  {
    from: file(`${msw}/server.ts`),
    allow: mswNode,
  },
  {
    from: file(`${api}/**`),
    disallow: { to: file(`${api}/{request,httpClient,interceptors,init}.ts`) },
    message: 'request вызывает только reactQuery. HTTP-клиент доступен в request и init.',
  },
  {
    from: file(`${api}/reactQuery.ts`),
    allow: { to: file(`${api}/request.ts`) },
  },
  {
    from: file(`${api}/request.ts`),
    allow: { to: file(`${api}/httpClient.ts`) },
  },
  {
    from: file(`${api}/init.ts`),
    allow: { to: file(`${api}/{httpClient,interceptors}.ts`) },
  },
  {
    from: file(`${api}/__tests__/**`),
    allow: { to: file(`${api}/**`) },
  },
  {
    from: file(app),
    disallow: { to: axios },
    message: 'Используйте useApiQuery или useApiMutation вместо прямого импорта Axios.',
  },
  {
    from: file(httpFiles),
    allow: { to: axios },
  },
]

const patterns = [
  {
    group: ['**/src/**'],
    message: 'Не используйте пути с /src/ в импортах, используйте алиасы',
  },
  {
    group: ['@/features/*/*'],
    message:
      'Импортируйте из папки фичи через index.ts (import { Something } from "@/features/feature-name")',
  },
  {
    group: ['@/shared/ui/*/*'],
    message: 'UI компоненты должны импортироваться через shared/ui/index.ts',
  },
]
const sourceFiles = ['src/**/*.{ts,tsx,js,jsx}']

export default [
  {
    name: 'architecture/imports',
    rules: { 'no-restricted-imports': ['error', { patterns }] },
  },
  {
    name: 'architecture/query-hooks',
    files: sourceFiles,
    ignores: [`${api}/reactQuery.ts`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns,
          paths: [
            {
              name: '@tanstack/react-query',
              importNames: ['useQuery', 'useMutation'],
              message: 'Используйте useApiQuery или useApiMutation из @/shared/api/reactQuery.',
            },
          ],
        },
      ],
    },
  },
  {
    name: 'architecture/http-api',
    files: sourceFiles,
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { project: './tsconfig.json' } },
      'boundaries/files': [{ category: 'source', pattern: app }],
    },
    rules: {
      'boundaries/dependencies': ['error', { default: 'allow', checkAllOrigins: true, policies }],
      'no-restricted-globals': [
        'error',
        {
          globals: [
            {
              name: 'fetch',
              message: 'Для запросов к API используйте useApiQuery или useApiMutation.',
            },
          ],
          checkGlobalObject: true,
        },
      ],
    },
  },
]
