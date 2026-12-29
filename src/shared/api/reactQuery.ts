import type { QueryKey, UseMutationOptions, UseQueryOptions } from '@tanstack/react-query'
import { useMutation, useQuery } from '@tanstack/react-query'

import type { AnyEndpoint, Endpoint, InferRes } from './endpoint'
import { assertRegistered } from './endpoints'
import type { RequestArgs, WithoutParams } from './request'
import { request } from './request'
import type { AppError } from './types'

type ReadEndpoint = Endpoint<void, unknown, unknown, unknown>

type QueryArgs<T extends ReadEndpoint, TTail extends Array<unknown> = []> = [T] extends [
  WithoutParams,
]
  ? [args?: RequestArgs<T>, ...TTail]
  : [args: RequestArgs<T>, ...TTail]

type QueryOptions<T extends ReadEndpoint> = Omit<
  UseQueryOptions<InferRes<T>, AppError, InferRes<T>, QueryKey>,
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

export function apiQueryKey<T extends ReadEndpoint>(endpoint: T, ...[args]: QueryArgs<T>) {
  return queryKey(endpoint, args)
}

export function useApiQuery<T extends ReadEndpoint>(
  endpoint: T,
  ...[args, options]: QueryArgs<T, [options?: QueryOptions<T>]>
) {
  return useQuery<InferRes<T>, AppError>({
    ...options,
    queryKey: queryKey(endpoint, args),
    queryFn: () => request(endpoint, args ?? ({} as RequestArgs<T>)),
  })
}

export function useApiMutation<T extends AnyEndpoint>(
  endpoint: T,
  options?: Omit<
    UseMutationOptions<InferRes<T>, AppError, RequestArgs<T>>,
    'mutationFn' | 'mutationKey'
  >,
) {
  assertRegistered(endpoint)
  return useMutation<InferRes<T>, AppError, RequestArgs<T>>({
    ...options,
    mutationKey: [endpoint.method, endpoint.path],
    mutationFn: (vars) => request(endpoint, vars),
  })
}
