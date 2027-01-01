import { HttpResponse } from 'msw/http'

import type { InferRequestBody } from '../endpoint'
import { endpoints } from '../endpoints'

import { getUserById, searchUsers } from './db/usersDb'
import { getEnum, getInt, getString } from './lib/query'
import { jsonError, jsonOk } from './responses'
import { getMe, patchMe } from './state'
import { withScenario } from './withScenario'

export const handlers = [
  withScenario(endpoints.auth.me, {
    happy: async () => await jsonOk(getMe()),
    forbidden: () => jsonError(403, 'No access'),
  }),

  withScenario(endpoints.auth.updateMe, {
    happy: async ({ request }) => {
      const body: unknown = await request.json()
      if (!body || typeof body !== 'object' || !('name' in body) || typeof body.name !== 'string') {
        return jsonError(400, 'Ожидается строковое поле name')
      }
      patchMe({ name: body.name } satisfies InferRequestBody<typeof endpoints.auth.updateMe>)

      // 204 No Content
      return new HttpResponse(null, { status: 204 })
    },
    forbidden: () => jsonError(403, 'No rights to update profile'),
  }),

  // ✅ path params: /users/:id
  withScenario(endpoints.users.byId, {
    happy: ({ params }) => {
      const id = String(params.id)
      const user = getUserById(id)
      if (!user) return jsonError(404, `User ${id} not found`)
      return jsonOk(user)
    },
  }),

  // ✅ query params: /users?q=&page=&limit=&sort=&order=
  withScenario(endpoints.users.search, {
    happy: ({ request }) => {
      const url = new URL(request.url)

      const q = getString(url, 'q')
      const page = getInt(url, 'page', { min: 1 }) ?? 1
      const limit = getInt(url, 'limit', { min: 1, max: 100 }) ?? 10
      const sort = getEnum(url, 'sort', ['name', 'createdAt'] as const) ?? 'createdAt'
      const order = getEnum(url, 'order', ['asc', 'desc'] as const) ?? 'desc'

      return jsonOk(searchUsers({ q, page, limit, sort, order }))
    },
  }),
]
