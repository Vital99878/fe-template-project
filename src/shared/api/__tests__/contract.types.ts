// Проверяет tsc. Функция не вызывается при запуске тестов.
import { expectTypeOf } from 'vitest'

import type { InferPath, InferQuery, InferReq, InferRes } from '../index'
import { endpoints } from '../index'
import { apiQueryKey, useApiMutation, useApiQuery } from '../reactQuery'
import { request } from '../request'

export function useApiContractExamples() {
  const path: InferPath<typeof endpoints.users.byId> = { id: '123' }
  const query: InferQuery<typeof endpoints.users.search> = { q: 'a', limit: 5, page: 1 }
  const body: InferReq<typeof endpoints.auth.updateMe> = { name: 'Ирина' }
  const user = useApiQuery(endpoints.users.byId, { path })
  const me = useApiQuery(endpoints.auth.me)
  expectTypeOf(me.data).toEqualTypeOf<InferRes<typeof endpoints.auth.me> | undefined>()
  useApiQuery(endpoints.auth.me, undefined, { enabled: false })
  useApiQuery(endpoints.users.search, { query })
  expectTypeOf(user.data).toEqualTypeOf<InferRes<typeof endpoints.users.byId> | undefined>()
  apiQueryKey(endpoints.users.search, { query })
  const update = useApiMutation(endpoints.auth.updateMe)
  update.mutate({ body })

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
