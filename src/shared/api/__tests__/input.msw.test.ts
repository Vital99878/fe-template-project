import { expect, it, vi } from 'vitest'

import { endpoints } from '../endpoints'
import { httpClient } from '../httpClient'
import { request } from '../request'

it('MSW отклоняет неправильный PATCH и сохраняет имя при корректном запросе', async () => {
  const before = await request(endpoints.auth.me)
  await expect(httpClient.patch('/me', { name: 7 })).rejects.toMatchObject({ status: 400 })
  await expect(request(endpoints.auth.me)).resolves.toEqual(before)
  await request(endpoints.auth.updateMe, { body: { name: 'Ирина' } })
  await expect(request(endpoints.auth.me)).resolves.toMatchObject({ name: 'Ирина' })
})

it('не принимает неизвестный сценарий и некорректный профиль из хранилища', async () => {
  localStorage.setItem(
    'msw:config',
    JSON.stringify({
      defaultScenario: 'forbidden',
      endpoints: { 'GET /me': 'other' },
    }),
  )
  localStorage.setItem('msw:state:me', JSON.stringify({ id: '1', name: 5 }))
  vi.resetModules()
  const { getMockConfig } = await import('../msw/mockConfig')
  const { getMe } = await import('../msw/state')
  expect(getMockConfig()).toEqual({ defaultScenario: 'happy', endpoints: {} })
  expect(getMe().name).toEqual(expect.any(String))
})

it('загружает проверенные настройки и профиль', async () => {
  const config = { defaultScenario: 'happy', endpoints: { 'GET /me': 'serverError' } }
  const user = { id: '7', name: 'Ирина', email: 'test@example.org', createdAt: '2026-01-01' }
  localStorage.setItem('msw:config', JSON.stringify(config))
  localStorage.setItem('msw:state:me', JSON.stringify(user))
  vi.resetModules()
  const { getMockConfig } = await import('../msw/mockConfig')
  const { getMe } = await import('../msw/state')
  expect(getMockConfig()).toEqual(config)
  expect(getMe()).toEqual(user)
})
