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
  const results = Array.isArray(report.results) ? report.results : []
  const hasProblems = results.some(
    (r) => (r.errors && r.errors.length) || (r.warnings && r.warnings.length),
  )
  if (!hasProblems) return ''

  let out = ''
  for (const r of results) {
    const input = r?.input ?? ''
    out += `⧗   Введено: ${input}\n`
    out += `✖   Сообщение коммита не соответствует требуемому формату.\n\n`

    const prefix = requireTicket ? '<КЛЮЧ> ' : ''
    out += requireTicket
      ? 'Ключ задачи обязателен.\n'
      : 'Ключ задачи необязателен. По умолчанию пишите без ключа.\n'
    out += 'Если указываете ключ, используйте реальный код проекта и номер задачи через дефис.\n'
    out += `  ${prefix}<тип>(<scope>): <краткое описание>\n`
    out += `  ${prefix}fix(api): исправить обработку ошибки\n\n`
    out += `Типы: ${ALLOWED_TYPES.join(', ')}\n`
    out += `Scope (если указан): ${allowedScopes.join(', ')}\n`
    out += `Заголовок до ${rules['header-max-length'][2]} символов.\n\n`
  }

  return out
}
