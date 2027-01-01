import type { HttpMethod } from './types'

// Ключ существует только в системе типов. Обычная пара method/path не является контрактом.
declare const contract: unique symbol

export type Endpoint<TRequestBody, TResponseBody, TQueryParams = void, TPathParams = void> = {
  readonly method: HttpMethod
  readonly path: string
  readonly [contract]: {
    body: TRequestBody
    response: TResponseBody
    query: TQueryParams
    path: TPathParams
  }
}

export type AnyEndpoint = Endpoint<unknown, unknown, unknown, unknown>
export type InferRequestBody<T extends AnyEndpoint> = T[typeof contract]['body']
export type InferResponseBody<T extends AnyEndpoint> = T[typeof contract]['response']
export type InferQueryParams<T extends AnyEndpoint> = T[typeof contract]['query']
export type InferPathParams<T extends AnyEndpoint> = T[typeof contract]['path']
