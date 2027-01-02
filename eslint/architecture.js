import boundaries from 'eslint-plugin-boundaries'

import queryImports from './query-imports.js'

const allSources = 'src/**/*'
const slicedLayers = ['pages', 'widgets', 'features', 'entities']
const layers = ['app', ...slicedLayers, 'shared']
const segments = ['ui', 'model', 'api', 'lib', 'config', '__tests__']
const sharedSegments = ['ui', 'lib', 'api', 'config']
// Исключаем точные имена сегментов. Например, ui-kit остаётся допустимым слайсом.
const sliceName = `((?!(?:${segments.join('|')})/)[^/]+)`
const elements = [
  { type: 'app', pattern: ['src/app', 'src/routes'], partialMatch: false },
  ...slicedLayers.map((type) => ({
    type,
    pattern: `src/${type}/${sliceName}`,
    capture: ['slice'],
    partialMatch: false,
  })),
  {
    type: 'shared',
    pattern: 'src/shared/(ui|lib)/*',
    capture: ['segment', 'module'],
    partialMatch: false,
    exclusive: true,
  },
  { type: 'shared', pattern: 'src/shared', partialMatch: false },
]
const assembly = ['src/main.tsx', 'src/routeTree.gen.ts', 'src/logo.svg']
const testRoot = ['src/app.test.tsx', 'src/test/**']
const storyRoot = 'src/stories/**'
const tests = [...testRoot, 'src/**/*.{test,spec}.*', 'src/**/__tests__/**']
const stories = [storyRoot, 'src/**/*.stories.*']
const api = 'src/shared/api'
const msw = `${api}/msw`
// module.source совпадает со всем пакетом msw, включая общие обработчики из msw/http.
const mswNode = { dependency: { source: 'msw/node' } }
const httpFiles = `${api}/{httpClient,interceptors,normalizeError}.ts`
const axios = { module: { source: ['axios', 'axios/**'] } }
const file = (path) => ({ file: { path } })
const except = (paths) => file(`!{${paths.join(',')}}`)
const layer = (type) => ({ element: { type } })
const mswPackage = { to: { module: { source: 'msw' } } }
const virtualMsw = { dependency: { source: 'virtual:msw' } }
const appTargets = [{ to: layer(layers) }, { to: file(assembly) }]
const sliceRoot = `src/{${slicedLayers.join(',')}}`
const slicePath = `${sliceRoot}/*`
const sharedPath = 'src/shared/{ui,lib}/*'
const modulePath = [slicePath, sharedPath]
const internal = { relationship: { to: 'internal' } }

// Последнее совпадение побеждает. Проверяем путь после разрешения алиасов TypeScript.
const policies = [
  { allow: { to: { module: { origin: ['external', 'core'] } } } },
  { from: file([...assembly, ...testRoot, storyRoot]), allow: appTargets },
  { from: layer('app'), allow: appTargets },
  ...slicedLayers.map((type, index) => ({
    from: layer(type),
    allow: [
      { to: layer([...slicedLayers.slice(index + 1), 'shared']) },
      { to: { element: { type, captured: { slice: '{{ from.element.captured.slice }}' } } } },
    ],
  })),
  { from: layer('shared'), allow: { to: layer('shared') } },
  { from: file(tests), allow: { to: file(testRoot) } },
  { from: file(stories), allow: { to: file(storyRoot) } },

  // Между модулями матрица открывает только корневой index.ts.
  {
    disallow: { to: { element: { path: slicePath, fileInternalPath: '!index.ts' } } },
    message:
      'Внутренний файл {{ dependency.source }}. Если направление разрешено, используйте @/{{ to.element.types.[0] }}/{{ to.element.captured.slice }}.',
  },
  {
    disallow: { to: { element: { path: sharedPath, fileInternalPath: '!index.ts' } } },
    message:
      'Внутренний файл {{ dependency.source }}. Используйте @/shared/{{ to.element.captured.segment }}/{{ to.element.captured.module }}.',
  },
  {
    from: { element: { path: modulePath } },
    allow: { dependency: internal },
    disallow: { dependency: internal, to: { element: { fileInternalPath: 'index.ts' } } },
    message:
      'Возврат к собственному индексу через {{ dependency.source }}. Импортируйте нужный файл напрямую по относительному пути.',
  },
  {
    from: file('src/shared/ui/**'),
    disallow: { to: file('src/shared/ui/index.ts') },
    message:
      'Не возвращайтесь в общий индекс через {{ dependency.source }}. Используйте вход конкретного UI-модуля.',
  },
  {
    from: except([
      'src/shared/ui/input/inputClasses.ts',
      'src/shared/ui/textarea/textareaClasses.ts',
    ]),
    disallow: { to: file('src/shared/ui/controlStyles.ts') },
    message:
      'Внутренний файл {{ dependency.source }}. Используйте @/shared/ui/input или @/shared/ui/textarea.',
  },

  // Точные ограничения HTTP и MSW имеют приоритет над матрицей слоёв.
  {
    from: file(allSources),
    disallow: { to: file(`${api}/**`) },
    message: 'Внутренний файл shared/api. Используйте @/shared/api или @/shared/api/reactQuery.',
  },
  {
    from: file(allSources),
    allow: { to: file(`${api}/{index,reactQuery}.ts`) },
  },
  {
    from: file(['src/main.tsx', 'src/test/setup.ts']),
    allow: { to: file(`${api}/init.ts`) },
  },
  {
    from: file(`${api}/**`),
    allow: { to: file(`${api}/**`) },
  },
  {
    from: file(allSources),
    disallow: [{ to: file(`${msw}/**`) }, virtualMsw],
    message:
      'В {{ from.file.path }} недоступна инфраструктура MSW. Запускайте моки из main.tsx, а в тестах используйте @/shared/api/msw/testing.',
  },
  { from: file('src/main.tsx'), allow: { to: file(`${msw}/index.ts`) } },
  { from: file(`${msw}/**`), allow: { to: file(`${msw}/**`) } },
  { from: file(`${msw}/start.ts`), allow: virtualMsw },
  {
    from: file(`${api}/**`),
    disallow: { to: file([`${api}/index.ts`, `${msw}/index.ts`]) },
    message:
      'Возврат к собственному индексу через {{ dependency.source }}. Используйте внутреннюю зависимость напрямую.',
  },
  {
    from: file(allSources),
    disallow: mswPackage,
    message:
      'В {{ from.file.path }} нельзя подключать MSW напрямую. Опишите обработчик в shared/api/msw.',
  },
  { from: file([`${msw}/**`, ...tests]), allow: mswPackage },
  // Этот запрет должен перекрывать и разрешение пакета msw для тестов.
  {
    from: file(allSources),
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
    from: file(allSources),
    disallow: { to: axios },
    message: 'Используйте useApiQuery или useApiMutation вместо прямого импорта Axios.',
  },
  {
    from: file(httpFiles),
    allow: { to: axios },
  },
  {
    disallow: { to: file('src/app/providers/queryClient.ts') },
    message: 'Общий клиент импортирует только QueryProvider. Используйте @/shared/api/reactQuery.',
  },
  {
    from: file('src/app/providers/QueryProvider.tsx'),
    allow: { to: file('src/app/providers/queryClient.ts') },
  },
  // Последними закрываем соседние тесты и истории, в том числе внутри shared/api.
  {
    from: except(tests),
    disallow: { to: file(tests) },
    message:
      'Из {{ from.file.path }} нельзя импортировать тесты. Вынесите общий код в рабочий модуль.',
  },
  {
    from: except([...tests, ...stories]),
    disallow: { to: file(stories) },
    message: 'Из {{ from.file.path }} нельзя импортировать истории. Подключите сам компонент.',
  },
]

const sourcePath = {
  group: ['**/src/**'],
  message: 'Не используйте пути с /src/ в импортах, используйте алиасы',
}
// Вне области boundaries оставляем прежние текстовые ограничения.
const patterns = [
  sourcePath,
  {
    group: ['@/features/*/*'],
    message:
      'Импортируйте из папки фичи через index.ts (import { Something } from "@/features/feature-name")',
  },
  {
    group: ['@/shared/ui/*/*'],
    message: 'Используйте публичный вход UI-модуля, например @/shared/ui/button.',
  },
]
const source = '*.{ts,tsx,js,jsx}'
const sourceFiles = [`src/**/${source}`]
// Одно или несколько слов из строчных букв и цифр с одиночным дефисом между ними.
const kebabCase = '+([a-z0-9])*(-+([a-z0-9]))'

// Маска выбирает только ошибочные пути. У каждого файла есть Program, даже без импортов.
function invalidPath(name, files, message) {
  return {
    name: `architecture/${name}`,
    files,
    rules: { 'no-restricted-syntax': ['error', { selector: 'Program', message }] },
  }
}

export default [
  invalidPath(
    'shared-segment',
    [`src/shared/${source}`, `src/shared/!(${sharedSegments.join('|')})/**/${source}`],
    `Недопустимый путь в shared. Поместите файл в один из сегментов: ${sharedSegments.join(', ')}.`,
  ),
  invalidPath(
    'slice-segment',
    [`${sliceRoot}/*/!(${segments.join('|')})/**/${source}`],
    `Неверный раздел слайса. Оставьте файл в корне слайса или перенесите в ${segments.join(', ')}.`,
  ),
  invalidPath(
    'slice-name',
    [`${sliceRoot}/!(${kebabCase})/**/${source}`],
    'Неверное имя слайса. Переименуйте папку сразу после слоя в kebab-case, например theme-switch.',
  ),
  {
    name: 'architecture/javascript',
    files: ['src/**/*.js'],
    languageOptions: { parserOptions: { project: './eslint/tsconfig.json' } },
  },
  {
    name: 'architecture/jsx',
    files: ['src/**/*.jsx'],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  },
  {
    name: 'architecture/imports',
    rules: { 'no-restricted-imports': ['error', { patterns }] },
  },
  {
    name: 'architecture/source-imports',
    files: sourceFiles,
    rules: { 'no-restricted-imports': ['error', { patterns: [sourcePath] }] },
  },
  {
    name: 'architecture/query-imports',
    files: ['src/**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}'],
    plugins: { project: { rules: { 'query-imports': queryImports } } },
    rules: { 'project/query-imports': 'error' },
  },
  {
    name: 'architecture/dependencies',
    files: sourceFiles,
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { project: './tsconfig.json' } },
      'boundaries/flag-as-external': {
        unresolvableAlias: false,
        customSourcePatterns: ['virtual:msw'],
      },
      'boundaries/elements': elements,
      'boundaries/files': [
        { category: 'assembly', pattern: assembly },
        { category: 'test', pattern: testRoot },
        { category: 'story', pattern: storyRoot },
      ],
    },
    rules: {
      'boundaries/no-unknown-files': 'error',
      'boundaries/no-unknown-dependencies': 'error',
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          checkAllOrigins: true,
          checkInternals: true,
          message:
            'Связь {{ from.file.path }} → {{ dependency.source }} запрещена. Используйте свой слайс или нижний слой. Соберите соседние слайсы выше.',
          policies,
        },
      ],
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
