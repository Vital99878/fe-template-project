import type { QueryKey } from '@tanstack/react-query'
import { useQueryClient } from '@tanstack/react-query'
import type { ErrorComponentProps } from '@tanstack/react-router'

import { ErrorScreen } from '@/shared/ui/blocks'

function extractQueryKey(error: unknown): QueryKey | undefined {
  if (!error || typeof error !== 'object' || !('__queryKey' in error)) return undefined
  return Array.isArray(error.__queryKey) ? error.__queryKey : undefined
}

export function RouteErrorBoundary({ error, reset }: ErrorComponentProps) {
  const qc = useQueryClient()

  const onRetry = () => {
    const key = extractQueryKey(error)
    if (key === undefined) {
      reset()
      return
    }

    qc.invalidateQueries({ queryKey: key, exact: true })
      .then(() => reset())
      .catch((cause: unknown) => console.error('Не удалось повторить запрос', cause))
  }

  return <ErrorScreen error={error} onRetry={onRetry} />
}
