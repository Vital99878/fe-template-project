import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { ESLint } from 'eslint'
import ts from 'typescript'

const factory = 'src/shared/api/endpoints.ts'
const rule = '@typescript-eslint/no-unsafe-type-assertion'
const normalize = (path) => path.replaceAll('\\', '/')
const manual = (path) =>
  path.startsWith('src/') && path !== 'src/routeTree.gen.ts' && /\.[cm]?[jt]sx?$/.test(path)

function location(tree, pos) {
  const { line, character } = tree.getLineAndCharacterOfPosition(pos)
  return { line: line + 1, column: character + 1 }
}

function fail(tree, pos, message) {
  const { line, column } = location(tree, pos)
  throw new Error(`${tree.fileName}:${line}:${column} — ${message}`)
}

// Читаем только промежутки перед токенами, включая конец файла.
// Так похожий текст внутри строки, шаблона или регулярного выражения остаётся данными.
function comments(tree) {
  const found = new Map()
  function visit(node) {
    if (!ts.isToken(node)) {
      for (const child of node.getChildren(tree)) visit(child)
      return
    }
    const start = node.getStart(tree)
    if (node.pos === start || ts.isJsxText(node)) return
    for (const range of [
      ...(ts.getLeadingCommentRanges(tree.text, node.pos) ?? []),
      ...(ts.getTrailingCommentRanges(tree.text, node.pos) ?? []),
    ]) {
      if (range.end <= start) found.set(range.pos, range)
    }
  }
  visit(tree)
  return found.values()
}

function directive(tree) {
  let approved
  for (const { pos, end, kind } of comments(tree)) {
    const block = kind === ts.SyntaxKind.MultiLineCommentTrivia
    const text = tree.text.slice(pos + 2, block ? end - 2 : end).trim()
    const inlineRule = /^eslint(?:\s|$)/.test(text) && (block || text.includes(':'))
    if (!inlineRule && !/^eslint-(?:disable|enable|env)\b/.test(text)) continue
    const match = /^eslint-disable-next-line\s+(\S+)\s+--\s+(.+)$/u.exec(text)
    if (!match || match[1] !== rule || location(tree, pos).line !== location(tree, end).line) {
      fail(
        tree,
        pos,
        `Разрешён только eslint-disable-next-line ${rule} -- причина. Уберите директиву.`,
      )
    }
    const words = match[2]
      .replace(/(?:[a-z]+:\/\/|www\.|[\w-]+\.[a-z]{2,}\b)\S*|[\p{L}\d_]+-\d+/giu, ' ')
      .match(/\p{L}+(?:[-'’]\p{L}+)*/gu)
    if (!words || words.length < 5)
      fail(tree, pos, 'Объясните причину минимум пятью словами без URL и ключа задачи.')
    if (approved || tree.fileName !== factory) {
      fail(tree, pos, `${rule}: исключение разрешено один раз в defineEndpoint. Уберите копию.`)
    }
    approved = { pos, line: location(tree, pos).line }
  }
  return approved
}

function named(node, name) {
  return ts.isIdentifier(node) && node.text === name
}

function isPrivateFactory(fn, tree) {
  if (
    !ts.isFunctionDeclaration(fn) ||
    fn.parent !== tree ||
    fn.asteriskToken ||
    fn.name?.text !== 'defineEndpoint' ||
    fn.modifiers?.length
  )
    return false
  return !tree.statements.some((statement) => {
    if (ts.isExportAssignment(statement)) return named(statement.expression, fn.name.text)
    if (
      !ts.isExportDeclaration(statement) ||
      !statement.exportClause ||
      !ts.isNamedExports(statement.exportClause)
    )
      return false
    return statement.exportClause.elements.some(
      (item) => (item.propertyName ?? item.name).text === fn.name.text,
    )
  })
}

function isFactoryReturn(node, tree) {
  if (tree.fileName !== factory || !ts.isAsExpression(node)) return false
  let outer = node
  while (ts.isParenthesizedExpression(outer.parent)) outer = outer.parent
  const statement = outer.parent
  if (
    !ts.isReturnStatement(statement) ||
    !ts.isBlock(statement.parent) ||
    !isPrivateFactory(statement.parent.parent, tree)
  )
    return false

  const { type, expression: call } = node
  const params = ['TRequestBody', 'TResponseBody', 'TQueryParams', 'TPathParams']
  if (
    !ts.isTypeReferenceNode(type) ||
    !named(type.typeName, 'Endpoint') ||
    type.typeArguments?.length !== params.length ||
    !type.typeArguments.every(
      (arg, i) =>
        ts.isTypeReferenceNode(arg) && named(arg.typeName, params[i]) && !arg.typeArguments,
    )
  )
    return false

  if (
    !ts.isCallExpression(call) ||
    call.questionDotToken ||
    call.typeArguments ||
    !ts.isPropertyAccessExpression(call.expression) ||
    call.expression.questionDotToken ||
    !named(call.expression.expression, 'Object') ||
    !named(call.expression.name, 'freeze') ||
    call.arguments.length !== 1
  )
    return false
  const [object] = call.arguments
  return (
    ts.isObjectLiteralExpression(object) &&
    object.properties.length === 2 &&
    object.properties.every(
      (field, i) =>
        ts.isShorthandPropertyAssignment(field) &&
        !field.objectAssignmentInitializer &&
        named(field.name, i === 0 ? 'method' : 'path'),
    )
  )
}

export function inspectSource(path, text) {
  const tree = ts.createSourceFile(normalize(path), text, ts.ScriptTarget.Latest, true)
  const error = tree.parseDiagnostics[0]
  if (error)
    fail(
      tree,
      error.start,
      `Ошибка разбора TS${error.code}: ${ts.flattenDiagnosticMessageText(error.messageText, ' ')}`,
    )

  const comment = directive(tree)
  let assertion
  function visit(node) {
    if (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) {
      if (!(ts.isAsExpression(node) && ts.isConstTypeReference(node.type))) {
        if (assertion || !isFactoryReturn(node, tree)) {
          fail(
            tree,
            node.getStart(),
            'Недопустимое приведение типа. Проверьте данные или используйте аннотацию либо satisfies. Исключение есть только у return defineEndpoint.',
          )
        }
        assertion = node
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(tree)
  if (!comment) return
  if (!assertion || location(tree, assertion.getStart()).line !== comment.line + 1) {
    fail(tree, comment.pos, `${rule}: директива не относится к return defineEndpoint. Уберите её.`)
  }
  return { tree, comment, assertion }
}

const normal = new ESLint()
const control = new ESLint({ allowInlineConfig: false })

export async function verifySuppression({ tree, comment, assertion }) {
  const filePath = tree.fileName
  const [active] = await normal.lintText(tree.text, { filePath })
  const [plain] = await control.lintText(tree.text, { filePath })
  const start = location(tree, assertion.getStart())
  const end = location(tree, assertion.end)
  const atAssertion = (m) =>
    m.ruleId === rule &&
    m.severity === 2 &&
    m.line === start.line &&
    m.column === start.column &&
    m.endLine === end.line &&
    m.endColumn === end.column
  const suppressed = active?.suppressedMessages ?? []
  const visible = plain?.messages.filter((m) => m.ruleId === rule) ?? []
  if (
    suppressed.length !== 1 ||
    !atAssertion(suppressed[0]) ||
    suppressed[0].suppressions.length !== 1 ||
    visible.length !== 1 ||
    !atAssertion(visible[0])
  ) {
    fail(
      tree,
      comment.pos,
      `${rule}: ожидалась одна ошибка на выражении return с теми же координатами без директивы. Удалите лишнее подавление и проверьте ESLint.`,
    )
  }
}

// В CI берём список с диска независимо от ignores. В хуке — только пути от lint-staged.
export async function checkSources(root, staged) {
  const paths = staged
    ? staged.map((path) => relative(root, path))
    : readdirSync(join(root, 'src'), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => relative(root, join(entry.parentPath, entry.name)))
  const files = paths.map(normalize).filter(manual).sort()
  if (!staged && !files.length)
    throw new Error(`${root}/src: нет исходников для проверки исключений`)
  for (const file of files) {
    const exception = inspectSource(file, readFileSync(join(root, file), 'utf8'))
    if (exception && !staged) await verifySuppression(exception)
  }
}

if (import.meta.main) {
  const paths = process.argv.slice(2)
  await checkSources(process.cwd(), paths.length ? paths : undefined)
}
