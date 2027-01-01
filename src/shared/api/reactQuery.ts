import type { QueryKey, UseMutationOptions, UseQueryOptions } from '@tanstack/react-query'
import { useMutation, useQuery } from '@tanstack/react-query'

import type { AnyEndpoint, Endpoint, InferResponseBody } from './endpoint'
import { assertRegistered } from './endpoints'
import type { RequestArgs, RequestParameters } from './request'
import { request } from './request'
import type { AppError } from './types'

type ReadEndpoint = Endpoint<void, unknown, unknown, unknown>

type QueryOptions<T extends ReadEndpoint> = Omit<
  UseQueryOptions<InferResponseBody<T>, AppError, InferResponseBody<T>, QueryKey>,
  'queryKey' | 'queryFn'
>

function queryKey(endpoint: ReadEndpoint, args?: { path?: unknown; query?: unknown }): QueryKey {
  assertRegistered(endpoint)
  const key: Array<unknown> = [endpoint.method, endpoint.path]
  if (args?.path !== undefined || args?.query !== undefined) {
    key.push({ path: args.path, query: args.query })
  }
  return key
}

export function apiQueryKey<T extends ReadEndpoint>(endpoint: T, ...[args]: RequestParameters<T>) {
  return queryKey(endpoint, args)
}

export function useApiQuery<T extends ReadEndpoint>(
  endpoint: T,
  ...[args, options]: RequestParameters<T, [options?: QueryOptions<T>]>
) {
  return useQuery<InferResponseBody<T>, AppError>({
    ...options,
    queryKey: queryKey(endpoint, args),
    queryFn: () => request(endpoint, args),
  })
}

export function useApiMutation<T extends AnyEndpoint>(
  endpoint: T,
  options?: Omit<
    UseMutationOptions<InferResponseBody<T>, AppError, RequestArgs<T>>,
    'mutationFn' | 'mutationKey'
  >,
) {
  assertRegistered(endpoint)
  return useMutation<InferResponseBody<T>, AppError, RequestArgs<T>>({
    ...options,
    mutationKey: [endpoint.method, endpoint.path],
    mutationFn: (vars) => request(endpoint, vars),
  })
}
