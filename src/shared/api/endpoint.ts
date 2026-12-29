import type { HttpMethod } from './types'

// Ключ существует только в системе типов. Обычная пара method/path не является контрактом.
declare const contract: unique symbol

export type Endpoint<TReq, TRes, TQuery = void, TPath = void> = {
  readonly method: HttpMethod
  readonly path: string
  readonly [contract]: {
    body: TReq
    response: TRes
    query: TQuery
    path: TPath
  }
}

export type AnyEndpoint = Endpoint<unknown, unknown, unknown, unknown>
export type InferReq<T extends AnyEndpoint> = T[typeof contract]['body']
export type InferRes<T extends AnyEndpoint> = T[typeof contract]['response']
export type InferQuery<T extends AnyEndpoint> = T[typeof contract]['query']
export type InferPath<T extends AnyEndpoint> = T[typeof contract]['path']
