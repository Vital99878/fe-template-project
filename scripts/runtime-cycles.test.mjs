import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checkRuntimeCycles } from './runtime-cycles.mjs'

test('в исходниках проекта нет циклов исполнения', () => {
  checkRuntimeCycles(process.cwd())
})

function example(name, files, cycle) {
  test(name, (t) => {
    const root = mkdtempSync(join(tmpdir(), 'fsd-cycle-'))
    const src = join(root, 'src')
    const project = join(root, 'tsconfig.json')
    mkdirSync(src)
    copyFileSync('tsconfig.json', project)
    const created = []
    t.after(() => {
      for (const path of created) unlinkSync(path)
      unlinkSync(project)
      rmdirSync(src)
      rmdirSync(root)
    })
    for (const [file, text] of Object.entries(files)) {
      const path = join(src, file)
      writeFileSync(path, text, { flag: 'wx' })
      created.push(path)
    }
    if (cycle) {
      assert.throws(() => checkRuntimeCycles(root), { message: `Цикл исполнения: ${cycle}` })
    } else {
      checkRuntimeCycles(root)
    }
  })
}

example('прямой импорт самого себя', { 'a.ts': "import './a'" }, 'src/a.ts → src/a.ts')

example(
  'прямая связь и возврат через алиас',
  {
    'a.ts': "import './b'",
    'b.ts': "import '@/a'",
  },
  'src/a.ts → src/b.ts → src/a.ts',
)

example(
  'в сообщении остаётся замкнутая цепочка без пути до неё',
  {
    'a.ts': "import './b'",
    'b.ts': "export * from './c'",
    'c.ts': "import './b'",
  },
  'src/b.ts → src/c.ts → src/b.ts',
)

example(
  'реэкспорт через индекс и косвенный возврат',
  {
    'a.ts': "export * from './index'",
    'index.ts': "export { value } from '@/view'",
    'view.tsx': "import './a'; export const value = <div />",
  },
  'src/a.ts → src/index.ts → src/view.tsx → src/a.ts',
)

example(
  'смешанный импорт с типом и значением участвует в графе',
  {
    'a.ts': "import { type T, n } from './b'; export const value: T = n",
    'b.ts': "import './a'; export type T = number; export const n = 1",
  },
  'src/a.ts → src/b.ts → src/a.ts',
)

example(
  'цикл между JS и JSX',
  {
    'a.js': "import './b.jsx'",
    'b.jsx': "import './a.js'; export const view = <div />",
  },
  'src/a.js → src/b.jsx → src/a.js',
)

example('общая зависимость двух модулей без возврата', {
  'a.ts': "import './b'; import '@/c'",
  'b.ts': "export * from '@/c'",
  'c.ts': 'export const value = 1',
})

example('обратные связи только через типы', {
  'a.ts': "import './b'; export type T = string",
  'b.ts': "import type { T } from './a'; export type { T } from '@/a'; export const s: T = ''",
})

example('именованные типы без значений и реэкспорт типов', {
  'a.ts': "import '@/b'; export type T = string",
  'b.ts': "import { type T } from './a'; export { type T } from '@/a'; export type * from './a'",
})

example('отложенный возврат не образует статического цикла', {
  'a.ts': "import './b'",
  'b.ts': "export const load = () => import('@/a')",
})

example(
  'отложенная загрузка не скрывает статическое ребро',
  {
    'a.ts': "void import('./b'); import './b'",
    'b.ts': "import './a'",
  },
  'src/a.ts → src/b.ts → src/a.ts',
)
