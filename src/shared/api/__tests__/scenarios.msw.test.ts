import { expect, it } from 'vitest'

import { endpoints } from '../endpoints'
import { resetMockConfig, setDefaultScenario, setEndpointScenario } from '../msw/mockConfig'
import { request } from '../request'

it('для GET /me локальный сценарий приоритетнее общего до сброса', async () => {
  setDefaultScenario('forbidden')
  setEndpointScenario(endpoints.auth.me, 'serverError')
  await expect(request(endpoints.auth.me)).rejects.toMatchObject({ status: 500 })

  setEndpointScenario(endpoints.auth.me)
  await expect(request(endpoints.auth.me)).rejects.toMatchObject({
    status: 403,
    message: 'No access',
  })

  resetMockConfig()
  await expect(request(endpoints.auth.me)).resolves.toMatchObject({ name: 'Виталий' })
})
