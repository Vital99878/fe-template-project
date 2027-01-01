import type { AnyEndpoint, Endpoint } from './endpoint'
import type { HttpMethod } from './types'

type GetCurrentUserResponseBody = { id: string; name: string }
export type UpdateCurrentUserRequestBody = { name: string }

export type UserDto = { id: string; name: string; email: string; createdAt: string }
type GetUserByIdPathParams = { id: string }
type GetUserByIdResponseBody = UserDto

type SearchUsersQueryParams = {
  q: string
  page: number
  limit: number
  sort?: string
  order?: string
}
type SearchUsersResponseBody = {
  limit: number
  page: number
  total: number
  items: Array<UserDto>
}

// Только реестр создаёт контракты. DTO нужны компилятору, в рантайме остаются метод и путь.
function defineEndpoint<TRequestBody, TResponseBody, TQueryParams = void, TPathParams = void>(
  method: HttpMethod,
  path: string,
): Endpoint<TRequestBody, TResponseBody, TQueryParams, TPathParams> {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- Типы запроса и ответа нужны компилятору. В объекте есть только method и path, поэтому ключ contract отсутствует.
  return Object.freeze({ method, path }) as Endpoint<
    TRequestBody,
    TResponseBody,
    TQueryParams,
    TPathParams
  >
}

export const endpoints = Object.freeze({
  auth: Object.freeze({
    me: defineEndpoint<void, GetCurrentUserResponseBody>('GET', '/me'),
    updateMe: defineEndpoint<UpdateCurrentUserRequestBody, void>('PATCH', '/me'),
  }),
  users: Object.freeze({
    byId: defineEndpoint<void, GetUserByIdResponseBody, void, GetUserByIdPathParams>(
      'GET',
      '/users/:id',
    ),
    search: defineEndpoint<void, SearchUsersResponseBody, SearchUsersQueryParams>('GET', '/users'),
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
