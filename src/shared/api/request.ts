import type { AnyEndpoint, Endpoint, InferPath, InferQuery, InferReq, InferRes } from './endpoint'
import { assertRegistered } from './endpoints'
import { httpClient } from './httpClient'

type Argument<TKey extends string, T> = [T] extends [void]
  ? { [P in TKey]?: never }
  : { [P in TKey]: T }

export type RequestArgs<T extends AnyEndpoint> = Argument<'body', InferReq<T>> &
  Argument<'query', InferQuery<T>> &
  Argument<'path', InferPath<T>> & {
    config?: { signal?: AbortSignal; timeout?: number }
  }

export type WithoutParams = Endpoint<void, unknown, void, void>

export type RequestParameters<T extends AnyEndpoint, TTail extends Array<unknown> = []> = [
  T,
] extends [WithoutParams]
  ? [args?: RequestArgs<T>, ...TTail]
  : [args: RequestArgs<T>, ...TTail]

function compilePath(template: string, params: unknown) {
  return template.replace(/:([A-Za-z0-9_]+)/g, (_, key: string) => {
    const value: unknown =
      params && typeof params === 'object' ? Reflect.get(params, key) : undefined
    if (typeof value !== 'string' && typeof value !== 'number') {
      throw new Error(`Missing path param: ${key}`)
    }
    return encodeURIComponent(String(value))
  })
}

export function request<T extends WithoutParams>(endpoint: T): Promise<InferRes<T>>
export function request<T extends AnyEndpoint>(
  endpoint: T,
  args: RequestParameters<NoInfer<T>>[0],
): Promise<InferRes<T>>
export async function request<T extends AnyEndpoint>(endpoint: T, args?: RequestArgs<T>) {
  assertRegistered(endpoint)
  const { data, status } = await httpClient.request<InferRes<T>>({
    method: endpoint.method,
    url: compilePath(endpoint.path, args?.path),
    params: args?.query,
    data: args?.body,
    signal: args?.config?.signal,
    timeout: args?.config?.timeout,
  })
  return status === 204 ? undefined : data
}
