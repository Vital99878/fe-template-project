// scripts/commitlint-formatter.cjs

const ALLOWED_TYPES = [
  'build',
  'chore',
  'ci',
  'docs',
  'feat',
  'fix',
  'perf',
  'refactor',
  'revert',
  'style',
  'test',
]

const { rules } = require('../commitlint.config.cjs')
const requireTicket = rules['ticket-required'][0] === 2
const allowedScopes = rules['scope-enum'][2]

module.exports = function format(report = {}) {
  const lines = []
  let hasErrors = false

  for (const { input, errors = [], warnings = [] } of report.results ?? []) {
    if (!errors.length && !warnings.length) continue

    const header = input?.split(/\r?\n/, 1)[0] || '(пустой заголовок)'
    lines.push(`⧗   ${header}`)
    for (const error of errors) {
      hasErrors = true
      lines.push(`✖   Ошибка [${error.name}] ${error.message}`)
    }
    for (const warning of warnings) {
      lines.push(`⚠   Предупреждение [${warning.name}] ${warning.message}`)
    }
    lines.push('')
  }

  if (hasErrors) {
    const prefix = requireTicket ? '<КЛЮЧ> ' : ''
    lines.push(
      requireTicket
        ? 'Ключ задачи обязателен.'
        : 'Ключ задачи необязателен. По умолчанию пишите без ключа.',
      'Если указываете ключ, используйте реальный код проекта и номер задачи через дефис.',
      `  ${prefix}<тип>(<scope>): <краткое описание>`,
      `Типы: ${ALLOWED_TYPES.join(', ')}`,
      `Scope (если указан): ${allowedScopes.join(', ')}`,
      `Заголовок до ${rules['header-max-length'][2]} символов.`,
      '',
    )
  }

  return lines.join('\n')
}
