const assert = require('node:assert/strict')
const test = require('node:test')

const format = require('./commitlint-formatter.cjs')

test('форматтер пропускает корректные коммиты и различает ошибки и предупреждения', () => {
  const output = format({
    results: [
      { input: 'fix(api): обновить профиль', errors: [], warnings: [] },
      {
        input: 'fix(unknown): исправить ответ\n\nТело коммита',
        errors: [{ name: 'scope-enum', message: 'Неизвестная область' }],
        warnings: [],
      },
      {
        input: 'docs: уточнить пример',
        errors: [],
        warnings: [{ name: 'body-leading-blank', message: 'Пропущена пустая строка' }],
      },
    ],
  })

  assert.ok(!output.includes('fix(api): обновить профиль'))
  assert.ok(!output.includes('Тело коммита'))
  assert.match(
    output,
    /fix\(unknown\): исправить ответ\n✖ +Ошибка \[scope-enum\] Неизвестная область/,
  )
  assert.match(
    output,
    /docs: уточнить пример\n⚠ +Предупреждение \[body-leading-blank\] Пропущена пустая строка/,
  )
  assert.equal(output.match(/✖/g)?.length, 1)
  assert.equal(output.match(/⚠/g)?.length, 1)
})
