import type { AnyEndpoint, Endpoint } from './endpoint'
import type { HttpMethod } from './types'

export type GetMeResponse = { id: string; name: string }
export type UpdateMeRequest = { name: string }
export type User = { id: string; name: string; email: string; createdAt: string }
export type UsersBySearch = { limit: number; page: number; total: number; items: Array<User> }
export type QueryToSearchUsers = {
  q: string
  page: number
  limit: number
  sort?: string
  order?: string
}

// Только реестр создаёт контракты. DTO нужны компилятору, в рантайме остаются метод и путь.
function defineEndpoint<TReq, TRes, TQuery = void, TPath = void>(
  method: HttpMethod,
  path: string,
): Endpoint<TReq, TRes, TQuery, TPath> {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- Типы запроса и ответа нужны компилятору. В объекте есть только method и path, поэтому ключ contract отсутствует.
  return Object.freeze({ method, path }) as Endpoint<TReq, TRes, TQuery, TPath>
}

export const endpoints = Object.freeze({
  auth: Object.freeze({
    me: defineEndpoint<void, GetMeResponse>('GET', '/me'),
    updateMe: defineEndpoint<UpdateMeRequest, void>('PATCH', '/me'),
  }),
  users: Object.freeze({
    byId: defineEndpoint<void, User, void, { id: string }>('GET', '/users/:id'),
    search: defineEndpoint<void, UsersBySearch, QueryToSearchUsers>('GET', '/users'),
  }),
})

// Копия через spread сохраняет статический тип, но не принадлежит реестру.
const registered = new Set<AnyEndpoint>(
  Object.values(endpoints).flatMap((group) => Object.values<AnyEndpoint>(group)),
)

export function assertRegistered(endpoint: AnyEndpoint) {
  if (!registered.has(endpoint)) {
    throw new TypeError('Unknown endpoint. Select an operation from endpoints.')
  }
}
