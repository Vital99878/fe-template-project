import type {
  AnyEndpoint,
  Endpoint,
  InferPathParams,
  InferQueryParams,
  InferRequestBody,
  InferResponseBody,
} from './endpoint'
import { assertRegistered } from './endpoints'
import { httpClient } from './httpClient'

type Argument<TKey extends string, T> = [T] extends [void]
  ? { [P in TKey]?: never }
  : { [P in TKey]: T }

export type RequestArgs<T extends AnyEndpoint> = Argument<'body', InferRequestBody<T>> &
  Argument<'query', InferQueryParams<T>> &
  Argument<'path', InferPathParams<T>> & {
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

export function request<T extends WithoutParams>(endpoint: T): Promise<InferResponseBody<T>>
export function request<T extends AnyEndpoint>(
  endpoint: T,
  args: RequestParameters<NoInfer<T>>[0],
): Promise<InferResponseBody<T>>
export async function request<T extends AnyEndpoint>(endpoint: T, args?: RequestArgs<T>) {
  assertRegistered(endpoint)
  const { data, status } = await httpClient.request<InferResponseBody<T>>({
    method: endpoint.method,
    url: compilePath(endpoint.path, args?.path),
    params: args?.query,
    data: args?.body,
    signal: args?.config?.signal,
    timeout: args?.config?.timeout,
  })
  return status === 204 ? undefined : data
}
