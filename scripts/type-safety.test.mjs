import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import test from 'node:test'
import { ESLint } from 'eslint'
import ts from 'typescript'

const prefix = '@typescript-eslint/'
const rules = [
  'no-explicit-any',
  'no-unsafe-assignment',
  'no-unsafe-member-access',
  'no-unsafe-call',
  'no-unsafe-argument',
  'no-unsafe-return',
  'no-unsafe-type-assertion',
  'no-unnecessary-type-assertion',
  'consistent-type-assertions',
  'no-floating-promises',
  'no-misused-promises',
  'ban-ts-comment',
].map((id) => prefix + id)
const eslint = new ESLint({ ruleFilter: ({ ruleId }) => rules.includes(ruleId) })
const app = 'src/shared/api/normalizeError.ts'
const types = 'src/shared/api/__tests__/contract.types.ts'

for (const path of [
  'src/shared/api/endpoints.ts',
  'src/pages/profile-me/ui/ProfileMePage.tsx',
  types,
  'src/shared/api/msw/handlers.ts',
  'src/stories/Actions.stories.tsx',
]) {
  test(`${path} — все правила активны и используют проект`, async () => {
    const config = await eslint.calculateConfigForFile(path)
    for (const id of rules) assert.equal(config.rules[id]?.[0], 2, id)
    assert.equal(config.linterOptions.reportUnusedDisableDirectives, 2)
    assert.equal(config.languageOptions.parserOptions.project, true)
    assert.equal(config.rules['boundaries/dependencies'][0], 2)
  })
}

function check(code, ids = [], filePath = app) {
  test(`${filePath} — ${code}`, async () => {
    const [result] = await eslint.lintText(code, { filePath })
    assert.equal(result.fatalErrorCount, 0)
    assert.deepEqual(result.suppressedMessages, [])
    assert.deepEqual(
      result.messages.map(({ ruleId, severity }) => [ruleId, severity]).sort(),
      ids.map((id) => [prefix + id, 2]).sort(),
      JSON.stringify(result.messages),
    )
  })
}

const dto = "import type { UpdateCurrentUserRequestBody } from './endpoints'\n"
for (const value of ['{}', '{\n  \n}']) {
  check(dto + `const body = ${value} as UpdateCurrentUserRequestBody`, [
    'consistent-type-assertions',
    'no-unsafe-type-assertion',
  ])
}
check(dto + "const body = { name: 'Ирина' } satisfies UpdateCurrentUserRequestBody")
check(dto + "const body: UpdateCurrentUserRequestBody = { name: 'Ирина' }")
check("const data = [{ name: 'Ирина' }] as const")
check('const data = [1] as number[]', ['consistent-type-assertions'])
check('let value: any', ['no-explicit-any'])
check("const data = JSON.parse('{}')", ['no-unsafe-assignment'])
check("JSON.parse('{}').name", ['no-unsafe-member-access'])
check("JSON.parse('{}')()", ['no-unsafe-call'])
check("declare function save(s: string): void; save(JSON.parse('{}'))", ['no-unsafe-argument'])
check("function load() { return JSON.parse('{}') }", ['no-unsafe-return'])
check(dto + 'const body = 5 as unknown as UpdateCurrentUserRequestBody', [
  'no-unsafe-type-assertion',
])
check('declare const text: string; const extra = text as string', ['no-unnecessary-type-assertion'])
check(
  dto +
    `const data: unknown = JSON.parse('{}')
if (data && typeof data === 'object' && 'name' in data && typeof data.name === 'string') {
  const request: UpdateCurrentUserRequestBody = { name: data.name }
}`,
)

const save = 'declare function save(): Promise<void>; '
check(save + 'save()', ['no-floating-promises'])
check(save + 'void save()', ['no-floating-promises'])
check(save + 'const click: () => void = async () => { await save() }', ['no-misused-promises'])
check(
  save + 'const button = <button onClick={async () => { await save() }} />',
  ['no-misused-promises'],
  'src/pages/profile-me/ui/ProfileMePage.tsx',
)
check(save + 'function submit() { return save() }')
check(save + 'async function submit() { await save() }')
check(save + 'declare function handleError(e: unknown): void; save().catch(handleError)')

for (const tag of ['ignore', 'nocheck', 'expect-error']) {
  check(`// @ts-${tag} — объяснение не открывает доступ в приложении\nconst n: number = ''`, [
    'ban-ts-comment',
  ])
}
check("// @ts-expect-error\nconst n: number = ''", ['ban-ts-comment'], types)
check("// @ts-expect-error — в тесте строка вместо числа\nconst n: number = ''", [], types)

test('tsc включает contract.types.ts, отклоняет пропуск name и лишний @ts-expect-error', () => {
  const config = ts.getParsedCommandLineOfConfigFile(
    resolve('tsconfig.json'),
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (d) => assert.fail(String(d.messageText)),
    },
  )
  const file = resolve(types)
  assert.ok(config.fileNames.some((name) => resolve(name) === file))
  const host = ts.createCompilerHost(config.options)
  const read = host.readFile
  host.readFile = (name) =>
    resolve(name) === file
      ? `
    import type { UpdateCurrentUserRequestBody } from '../endpoints'
    export const missing = {} satisfies UpdateCurrentUserRequestBody
    // @ts-expect-error — при корректном DTO эта директива лишняя
    export const valid = { name: 'Ирина' } satisfies UpdateCurrentUserRequestBody
  `
      : read(name)
  const program = ts.createProgram([file], config.options, host)
  const source = program.getSourceFile(file)
  assert.ok(source)
  const diagnostics = program.getSemanticDiagnostics(source)
  assert.deepEqual(
    diagnostics.map((d) => d.code),
    [1360, 2578],
  )
  assert.match(ts.flattenDiagnosticMessageText(diagnostics[0].messageText, '\n'), /name/)
})
