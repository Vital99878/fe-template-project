import { expect, it } from 'vitest'

import { toAppError } from '@/shared/lib/errors'

import { normalizeError } from '../normalizeError'

it.each([
  [undefined, 'NETWORK'],
  ['ERR_CANCELED', 'CANCELED'],
  ['ETIMEDOUT', 'TIMEOUT'],
  ['ECONNABORTED', 'TIMEOUT'],
])('ошибка Axios без ответа, код %s', (code, expected) => {
  const cause = { isAxiosError: true, code, message: 'axios' }
  expect(toAppError(cause)).toMatchObject({ code: expected, cause })
})

it('сохраняет сообщение и первый непустой requestId при повторной обработке', () => {
  const data = { message: 'Нет доступа' }
  const headers = { 'x-request-id': ' ', 'x-rquid': 'request-1', 'x-correlation-id': 'request-2' }
  const error = normalizeError({ isAxiosError: true, response: { status: 403, data, headers } })
  expect(error).toMatchObject({
    code: 'HTTP_ERROR',
    status: 403,
    details: data,
    message: data.message,
    requestId: 'request-1',
  })
  expect(toAppError(error)).toBe(error)
})

it.each([null, 'строка', { message: 17 }])('некорректное тело ответа %j', (data) => {
  const headers = { 'x-request-id': 3, 'x-correlation-id': 'trace' }
  const response = { status: 500, data, headers }
  expect(normalizeError({ isAxiosError: true, response })).toMatchObject({
    message: 'Ошибка сервера (500)',
    details: data,
    requestId: 'trace',
  })
})

it('отбрасывает неверные значения кода, статуса и requestId', () => {
  for (const fields of [{ code: 'bad' }, { status: 'wrong' }, { requestId: {} }]) {
    expect(toAppError({ code: 'NETWORK', message: 'test', ...fields }).code).toBe('UNKNOWN')
  }
})
