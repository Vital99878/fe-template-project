import { afterEach, expect, it, vi } from 'vitest'

import { httpClient } from '../httpClient'
import * as api from '../index'
import { initApi } from '../init'
import * as hooks from '../reactQuery'
import { request } from '../request'

afterEach(() => {
  vi.restoreAllMocks()
})

it('@/shared/api экспортирует только два значения — endpoints и normalizeError', () => {
  expect(Object.keys(api).sort()).toEqual(['endpoints', 'normalizeError'])
})

it('@/shared/api/reactQuery экспортирует только функцию создания ключа кеша и два хука', () => {
  expect(Object.keys(hooks).sort()).toEqual(['apiQueryKey', 'useApiMutation', 'useApiQuery'])
})

it('после запуска тестовой среды initApi не добавляет повторные перехватчики', () => {
  const register = vi.spyOn(httpClient.interceptors.response, 'use')
  initApi()
  initApi()
  expect(register).not.toHaveBeenCalled()
})

it('отклоняет копию контракта до отправки HTTP-запроса', async () => {
  const send = vi.spyOn(httpClient, 'request').mockRejectedValue(new Error('Неожиданный запрос'))
  const me = api.endpoints.auth.me
  expect(Object.isFrozen(me)).toBe(true)
  expect(Reflect.ownKeys(me).sort()).toEqual(['method', 'path'])
  expect(me).toEqual({ method: 'GET', path: '/me' })
  const copy = { ...me }
  expect(() => hooks.apiQueryKey(copy)).toThrow(TypeError)
  await expect(request(copy)).rejects.toThrow(TypeError)
  expect(send).not.toHaveBeenCalled()
})

it('из расширенного config пропускает timeout, сохраняя адрес, метод и данные операции', async () => {
  const send = vi.spyOn(httpClient, 'request').mockResolvedValue({ status: 204 })
  const body = { name: 'Ирина' }
  const config = {
    timeout: 5000,
    baseURL: 'https://other.invalid',
    url: '/other',
    method: 'POST',
    data: { name: 'Анна' },
    params: { page: 10 },
  }

  await request(api.endpoints.auth.updateMe, { body, config })

  expect(send).toHaveBeenCalledOnce()
  const [sent] = send.mock.calls[0]
  expect(sent).toMatchObject({ timeout: 5000, url: '/me', method: 'PATCH', data: body })
  expect(sent.baseURL).toBeUndefined()
  expect(sent.params).toBeUndefined()
})
