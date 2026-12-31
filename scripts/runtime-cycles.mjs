import { globSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { resolve } from 'eslint-import-resolver-typescript'
import ts from 'typescript'

// Учитываем статические связи ES-модулей, включая импорты ради побочного эффекта.
function runtimeSource(node) {
  if (ts.isImportDeclaration(node)) {
    const clause = node.importClause
    if (clause?.isTypeOnly) return
    const bindings = clause?.namedBindings
    if (!clause?.name && bindings && ts.isNamedImports(bindings) && onlyTypes(bindings)) return
  } else if (ts.isExportDeclaration(node)) {
    if (node.isTypeOnly) return
    const clause = node.exportClause
    if (clause && ts.isNamedExports(clause) && onlyTypes(clause)) return
  } else return

  return node.moduleSpecifier?.text
}

function onlyTypes({ elements }) {
  return elements.length > 0 && elements.every((item) => item.isTypeOnly)
}

function dependencies(file, project) {
  const tree = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest)
  const targets = new Set()
  for (const statement of tree.statements) {
    const source = runtimeSource(statement)
    if (!source?.startsWith('.') && !source?.startsWith('@/')) continue
    const target = resolve(source, file, { project })
    if (!target.found || !target.path) {
      throw new Error(`Не удалось разрешить локальную зависимость ${file} → ${source}`)
    }
    targets.add(target.path)
  }
  return targets
}

export function checkRuntimeCycles(root) {
  const project = join(root, 'tsconfig.json')
  const files = globSync('src/**/*.{ts,tsx,js,jsx}', { cwd: root })
    .filter((file) => !file.endsWith('.d.ts'))
    .sort()
  if (!files.length) throw new Error(`В ${root} нет исходников для проверки циклов`)

  const graph = new Map()
  for (const path of files) {
    const file = join(root, path)
    graph.set(file, dependencies(file, project))
  }

  // Назад в текущий путь — цикл. Повторный вход в уже проверенное поддерево безопасен.
  const path = []
  const done = new Set()
  function visit(file) {
    if (done.has(file) || !graph.has(file)) return
    const start = path.indexOf(file)
    if (start !== -1) {
      const cycle = path
        .slice(start)
        .concat(file)
        .map((item) => relative(root, item).split(sep).join('/'))
      throw new Error(`Цикл исполнения: ${cycle.join(' → ')}`)
    }
    path.push(file)
    for (const target of graph.get(file)) visit(target)
    path.pop()
    done.add(file)
  }
  for (const file of graph.keys()) visit(file)
}
