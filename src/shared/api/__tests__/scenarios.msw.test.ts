import { expect, it } from 'vitest'

import { api, request } from '@/shared/api'

import { resetMockConfig, setDefaultScenario, setEndpointScenario } from '../msw/mockConfig'

it('для GET /me локальный сценарий приоритетнее общего до сброса', async () => {
  setDefaultScenario('forbidden')
  setEndpointScenario(api.auth.me, 'serverError')
  await expect(request(api.auth.me)).rejects.toMatchObject({ status: 500 })

  setEndpointScenario(api.auth.me)
  await expect(request(api.auth.me)).rejects.toMatchObject({ status: 403, message: 'No access' })

  resetMockConfig()
  await expect(request(api.auth.me)).resolves.toMatchObject({ name: 'Виталий' })
})
