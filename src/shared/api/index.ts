import type {
  AnyEndpoint,
  Endpoint,
  InferPathParams,
  InferQueryParams,
  InferRequestBody,
  InferResponseBody,
} from './endpoint'

export type { Endpoint, InferPathParams, InferQueryParams, InferRequestBody, InferResponseBody }
export { endpoints } from './endpoints'
export { normalizeError } from './normalizeError'
export type { ApiErrorCode, AppError, HttpMethod } from './types'

/** @deprecated Используйте {@link InferRequestBody}. */
export type InferReq<T extends AnyEndpoint> = InferRequestBody<T>

/** @deprecated Используйте {@link InferResponseBody}. */
export type InferRes<T extends AnyEndpoint> = InferResponseBody<T>

/** @deprecated Используйте {@link InferQueryParams}. */
export type InferQuery<T extends AnyEndpoint> = InferQueryParams<T>

/** @deprecated Используйте {@link InferPathParams}. */
export type InferPath<T extends AnyEndpoint> = InferPathParams<T>
