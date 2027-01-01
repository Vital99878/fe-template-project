import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { ESLint } from 'eslint'
import { checkSources, inspectSource, verifySuppression } from './source-policy.mjs'

const file = 'src/shared/api/endpoints.ts'
const rule = '@typescript-eslint/no-unsafe-type-assertion'
const directive = `// eslint-disable-next-line ${rule}`
const comment = `${directive} -- Типы параметров нужны только компилятору`
const cast =
  'Object.freeze({ method, path }) as Endpoint<TRequestBody, TResponseBody, TQueryParams, TPathParams>'
const signature =
  'function defineEndpoint<TRequestBody, TResponseBody, TQueryParams = void, TPathParams = void>(method: HttpMethod, path: string)'
const imports =
  "import type { Endpoint } from './endpoint'\nimport type { HttpMethod } from './types'"
const example = `${imports}\n\n${signature} {\n  ${comment}\n  return ${cast}\n}`

test('независимый обход src и сопоставление фактических подавлений ESLint', async () => {
  await checkSources(process.cwd())
})

test('одно ожидаемое подавление, без директивы видна та же ошибка', async () => {
  await verifySuppression(inspectSource(file, example))
  const [plain] = await new ESLint().lintText(example.replace(comment, ''), { filePath: file })
  assert.deepEqual(
    plain.messages.map((m) => [m.ruleId, m.severity, m.line]),
    [[rule, 2, 6]],
  )
})

test('пустые строки, CRLF, путь Windows и переносы внутри выражения', async () => {
  const text =
    '\n\n' + example.replace('method, path', '\n method,\n path,\n').replaceAll('\n', '\r\n')
  await verifySuppression(inspectSource(file.replaceAll('/', '\\'), text))
})

test('пять английских слов и последующее удаление исключения', () => {
  assert.ok(
    inspectSource(
      file,
      example.replace(comment, `${directive} -- Only compiler needs contract metadata`),
    ),
  )
  assert.equal(
    inspectSource(file, 'export const operation = { method: "GET" } as const'),
    undefined,
  )
})

test('когда в типе нет служебного ключа, больше нечего подавлять', async () => {
  const withoutKey = example.replace(
    imports,
    `type HttpMethod = 'GET'
type Endpoint<A, B, C, D> = Readonly<{ method: HttpMethod; path: string }>`,
  )
  await assert.rejects(verifySuppression(inspectSource(file, withoutKey)), /ожидалась одна ошибка/)
})

test('неиспользуемое отключение само по себе даёт error в ESLint', async () => {
  const [result] = await new ESLint().lintText(`${comment}\nexport const method = 'GET'`, {
    filePath: file,
  })
  assert.equal(result.messages.length, 1)
  assert.equal(result.messages[0].severity, 2)
  assert.match(result.messages[0].message, /Unused eslint-disable/)
})

function rejects(name, code, reason, path = file) {
  test(name, () => {
    if (path === file) assert.notEqual(code, example, 'Подстановка не изменила исходный пример')
    assert.throws(
      () => inspectSource(path, code),
      (error) => {
        assert.ok(error.message.startsWith(path + ':'))
        assert.match(error.message, /:\d+:\d+ — /)
        assert.match(error.message, reason)
        return true
      },
    )
  })
}

rejects('точная копия в другом файле', example, /Уберите копию/, 'src/shared/api/another.ts')
rejects(
  'точная копия в соседней функции',
  example.replace('defineEndpoint', 'neighbor'),
  /приведение/,
)
rejects(
  'копирование вместе с выражением при сохранении оригинала',
  example + '\n' + example.slice(imports.length).replace('defineEndpoint', 'other'),
  /Уберите копию/,
)
rejects(
  'вложенная функция',
  example.replace(comment, `function inner() {\n${comment}`) + '}',
  /приведение/,
)
rejects('публичная фабрика', example.replace(signature, 'export ' + signature), /приведение/)
rejects('косвенный экспорт фабрики', example + '\nexport { defineEndpoint as make }', /приведение/)
rejects(
  'директива у другого оператора',
  example.replace('return ', 'const another = 1\nreturn '),
  /не относится/,
)
rejects(
  'другая форма объекта',
  example.replace('method, path', 'method, path, extra'),
  /приведение/,
)
rejects('изменён вызов', example.replace('Object.freeze', 'Object.seal'), /приведение/)
rejects(
  'переставлены параметры строки запроса и пути в приведении к Endpoint',
  example.replace('TQueryParams, TPathParams>', 'TPathParams, TQueryParams>'),
  /приведение/,
)
rejects(
  'второе приведение в той же строке',
  example.replace('return ', 'const v = 1 as number; return '),
  /приведение/,
)
rejects(
  'второй возврат без комментария',
  example.replace('\n}', `\nreturn ${cast}\n}`),
  /приведение/,
)
rejects('неиспользуемая директива', example.replace(cast, 'null'), /не относится/)
rejects('два отключения', example.replace(comment, `${comment}\n${comment}`), /Уберите копию/)
rejects('нет причины', example.replace(comment, directive), /причина/)
rejects(
  'ссылка без протокола не добавляет слов',
  example.replace(comment, `${directive} -- Only four words here example.org/path`),
  /пятью словами/,
)
rejects(
  'четыре слова, URL, ключ и знаки',
  example.replace(
    comment,
    `${directive} -- Только четыре слова здесь https://example.com/a/b TASK-12 !!!`,
  ),
  /пятью словами/,
)
rejects(
  'четыре английских слова',
  example.replace(comment, `${directive} -- Only four words here`),
  /пятью словами/,
)
rejects('неверный ID', example.replace(rule, 'no-console'), /Уберите директиву/)
rejects('несколько правил', example.replace(rule, rule + ', no-console'), /Уберите директиву/)
for (const text of [
  '/* eslint-disable */',
  '/* eslint-disable no-console */\n/* eslint-enable */',
  'const x = 1 // eslint-disable-line no-console',
  '/* eslint no-console: "off" */',
  '// eslint no-console: off',
  '/* eslint @typescript-eslint/no-unsafe-assignment: 0 */',
  'const x = 1; /* eslint-disable */',
  'const view = <div>{/* eslint-disable */}</div>',
]) {
  rejects(text, text, /Уберите директиву/, 'src/app/example.tsx')
}
rejects('расширение типа без комментария', 'const v = 1 as unknown', /приведение/)
rejects('угловой синтаксис', 'const v = <number>value', /приведение/)
rejects('двойное приведение', 'const v = value as unknown as string', /приведение/)
rejects('неверный синтаксис', 'const v = ;', /Ошибка разбора/)
test('строка, шаблон, псевдоним, satisfies и as const', () => {
  inspectSource(
    file,
    "import { x as y } from './x'\nconst text = '/* eslint-disable */'\nconst t = `// eslint-disable-next-line`\nconst v = { y } as const satisfies {y: string}",
  )
})

test('пустой каталог, генерация, ложная метка и ошибка чтения', async () => {
  const root = mkdtempSync(join(tmpdir(), 'source-policy-'))
  const src = join(root, 'src')
  const files = []
  function create(name, code) {
    const path = join(src, name)
    writeFileSync(path, code, { flag: 'wx' })
    files.push(path)
  }
  try {
    mkdirSync(src)
    await assert.rejects(checkSources(root), /нет исходников/)
    create('routeTree.gen.ts', '/* eslint-disable */')
    create('main.tsx', 'export {}')
    await checkSources(root)
    create('manual.ts', '// generated\nconst n = 1 as number')
    await assert.rejects(checkSources(root), /src\/manual.ts:2:11/)
    await assert.rejects(checkSources(root, [join(src, 'missing.ts')]), /missing\.ts/)
  } finally {
    for (const path of files) unlinkSync(path)
    rmdirSync(src)
    rmdirSync(root)
  }
})
