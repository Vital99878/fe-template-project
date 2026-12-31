import type { AppError } from '@/shared/api'
import { normalizeError } from '@/shared/api'

function isAppError(value: unknown): value is AppError {
  if (!value || typeof value !== 'object') return false
  return (
    'code' in value &&
    (value.code === 'NETWORK' ||
      value.code === 'TIMEOUT' ||
      value.code === 'CANCELED' ||
      value.code === 'HTTP_ERROR' ||
      value.code === 'UNKNOWN') &&
    'message' in value &&
    typeof value.message === 'string' &&
    (!('status' in value) || value.status === undefined || typeof value.status === 'number') &&
    (!('requestId' in value) ||
      value.requestId === undefined ||
      typeof value.requestId === 'string')
  )
}

export function toAppError(error: unknown): AppError {
  try {
    if (isAppError(error)) return error
    return normalizeError(error)
  } catch {
    return {
      code: 'UNKNOWN',
      message: error instanceof Error ? error.message : 'Неизвестная ошибка',
    }
  }
}
