// Проверяет tsc. Функция не вызывается при запуске тестов.
import { expectTypeOf } from 'vitest'

import type {
  InferPath,
  InferPathParams,
  InferQuery,
  InferQueryParams,
  InferReq,
  InferRequestBody,
  InferRes,
  InferResponseBody,
} from '../index'
import { endpoints } from '../index'
import { apiQueryKey, useApiMutation, useApiQuery } from '../reactQuery'
import { request } from '../request'

export function useApiContractExamples() {
  const me = useApiQuery(endpoints.auth.me)
  expectTypeOf(me.data).toEqualTypeOf<{ id: string; name: string } | undefined>()
  expectTypeOf(me.data).toEqualTypeOf<InferResponseBody<typeof endpoints.auth.me> | undefined>()
  useApiQuery(endpoints.auth.me, undefined, { enabled: false })

  const body: InferRequestBody<typeof endpoints.auth.updateMe> = { name: 'Ирина' }
  const update = useApiMutation(endpoints.auth.updateMe)
  expectTypeOf<Parameters<typeof update.mutate>[0]['body']>().toEqualTypeOf<{ name: string }>()
  expectTypeOf<InferResponseBody<typeof endpoints.auth.updateMe>>().toEqualTypeOf<void>()
  expectTypeOf<ReturnType<typeof update.mutateAsync>>().toEqualTypeOf<Promise<void>>()
  update.mutate({ body })

  type ExpectedUser = { id: string; name: string; email: string; createdAt: string }
  const path: InferPathParams<typeof endpoints.users.byId> = { id: '123' }
  expectTypeOf(path).toEqualTypeOf<{ id: string }>()
  const user = useApiQuery(endpoints.users.byId, { path })
  expectTypeOf(user.data).toEqualTypeOf<ExpectedUser | undefined>()
  expectTypeOf(user.data).toEqualTypeOf<
    InferResponseBody<typeof endpoints.users.byId> | undefined
  >()

  const query: InferQueryParams<typeof endpoints.users.search> = { q: 'a', limit: 5, page: 1 }
  expectTypeOf(query).toEqualTypeOf<{
    q: string
    page: number
    limit: number
    sort?: string
    order?: string
  }>()
  const search = useApiQuery(endpoints.users.search, { query })
  expectTypeOf(search.data).toEqualTypeOf<
    { limit: number; page: number; total: number; items: Array<ExpectedUser> } | undefined
  >()
  apiQueryKey(endpoints.users.search, { query })

  // Совместимость прежних имён из публичного входа shared/api.
  expectTypeOf<InferReq<typeof endpoints.auth.updateMe>>().toEqualTypeOf<typeof body>()
  expectTypeOf<InferRes<typeof endpoints.auth.me>>().toEqualTypeOf<
    InferResponseBody<typeof endpoints.auth.me>
  >()
  expectTypeOf<InferQuery<typeof endpoints.users.search>>().toEqualTypeOf<typeof query>()
  expectTypeOf<InferPath<typeof endpoints.users.byId>>().toEqualTypeOf<typeof path>()

  // @ts-expect-error — запрос поиска требует объект query
  useApiQuery(endpoints.users.search, {})
  // @ts-expect-error — PATCH требует тело запроса
  update.mutate({})
  // @ts-expect-error — метод и путь не подтверждают регистрацию операции
  useApiQuery({ method: 'GET', path: '/me' })
  // @ts-expect-error — для пользователя требуется параметр пути id
  useApiQuery(endpoints.users.byId)
  // @ts-expect-error — ключ поиска обязан учитывать параметры запроса
  apiQueryKey(endpoints.users.search)
  // @ts-expect-error — поле name должно быть строкой
  update.mutate({ body: { name: 7 } })
  // @ts-expect-error — адрес запроса задаёт только реестр
  useApiQuery(endpoints.auth.me, { config: { url: '/other' } })
}

export async function transportContractExamples() {
  await request(endpoints.auth.me)
  // @ts-expect-error — транспорт не должен принимать пропущенный path
  await request(endpoints.users.byId, undefined)
  // @ts-expect-error — транспорт не должен принимать пропущенный query
  await request(endpoints.users.search, undefined)
  // @ts-expect-error — транспорт не должен принимать пропущенный body
  await request(endpoints.auth.updateMe, undefined)
}
