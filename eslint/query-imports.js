import { relative } from 'node:path'

const query = '@tanstack/react-query'
const provider = 'src/app/providers/QueryProvider.tsx'

// Точные пути. Разрешение на тип не даёт права получить значение при выполнении.
export const permissions = [
  {
    files: ['src/shared/api/reactQuery.ts'],
    source: query,
    values: ['useQuery', 'useMutation'],
    types: ['QueryKey', 'UseQueryOptions', 'UseMutationOptions'],
    reason: 'Обёртки связывают ключ и запрос с одной операцией реестра.',
  },
  {
    files: ['src/app/providers/queryClient.ts'],
    source: query,
    values: ['QueryClient'],
    reason: 'Создаёт клиент приложения с общими настройками кеша.',
  },
  {
    files: [provider],
    source: query,
    values: ['QueryClientProvider'],
    reason: 'Передаёт клиент приложения дереву компонентов через контекст.',
  },
  {
    files: [provider],
    source: '@tanstack/react-query-devtools',
    values: ['ReactQueryDevtools'],
    reason: 'Показывает состояние кеша в режиме разработки.',
  },
  {
    files: ['src/app/providers/router/RouteErrorBoundary.tsx'],
    source: query,
    values: ['useQueryClient'],
    types: ['QueryKey'],
    reason: 'При повторе инвалидирует только ключ из ошибки маршрута.',
  },
  {
    files: ['src/shared/ui/blocks/page-query-guard/PageQueryGuard.tsx'],
    source: query,
    types: ['QueryKey', 'UseQueryResult'],
    reason: 'Описывает результат чтения и ключ для повтора.',
  },
  {
    files: [
      'src/app/providers/router/RouteErrorBoundary.test.tsx',
      'src/test/msw-query.error.test.tsx',
      'src/test/msw-query.smoke.test.tsx',
    ],
    source: query,
    values: ['QueryClient', 'QueryClientProvider'],
    reason: 'Изолирует кеш при проверке чтения, ошибки и повтора.',
  },
  {
    files: ['src/test/msw-mutation.invalidate.test.tsx'],
    source: query,
    values: ['QueryClient', 'QueryClientProvider', 'useQueryClient'],
    reason: 'Проверяет обновление профиля после мутации на изолированном клиенте.',
  },
]

const queryPackage =
  /^@tanstack\/(?:react-query(?:-devtools)?|query-core|query-devtools)(?:$|[/?#])/

function allowed(node, permission) {
  if (!permission?.reason?.trim() || node.type !== 'ImportDeclaration') return false
  if (!node.specifiers.length) return false
  return node.specifiers.every((specifier) => {
    if (specifier.type !== 'ImportSpecifier') return false
    const typeOnly = node.importKind === 'type' || specifier.importKind === 'type'
    const names = typeOnly ? permission.types : permission.values
    return names?.includes(specifier.imported.name ?? specifier.imported.value)
  })
}

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      denied:
        'В {{file}} запрещён прямой доступ к {{source}}. Используйте @/shared/api/reactQuery. Для нового доступа обоснуйте файл и имена в eslint/query-imports.js.',
    },
  },
  create(context) {
    const file = relative(import.meta.dirname + '/..', context.filename).replaceAll('\\', '/')

    function check(node, target = node.source) {
      const source =
        target?.type === 'TemplateLiteral' && !target.expressions.length
          ? target.quasis[0].value.cooked
          : target?.value
      if (typeof source !== 'string' || !queryPackage.test(source)) return

      const permission = permissions.find((p) => p.source === source && p.files.includes(file))
      if (!allowed(node, permission)) {
        context.report({ node, messageId: 'denied', data: { file, source } })
        return
      }

      // Импорт с последующим export { alias } тоже открывает доступ другим модулям.
      for (const binding of context.sourceCode.getDeclaredVariables(node)) {
        for (const { identifier } of binding.references) {
          if (['ExportSpecifier', 'ExportDefaultDeclaration'].includes(identifier.parent.type)) {
            context.report({ node: identifier, messageId: 'denied', data: { file, source } })
          }
        }
      }
    }

    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
      TSImportType: check,
      TSExternalModuleReference: (node) => check(node, node.expression),
      'CallExpression[callee.name="require"]': (node) => check(node, node.arguments[0]),
    }
  },
}
