import { AlertTriangle } from 'lucide-react'
import type { ReactNode } from 'react'

import { cx } from '@/shared/lib/cx'
import { toAppError } from '@/shared/lib/errors/toAppError'
import { Card } from '@/shared/ui/card'

const retry =
  'rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-fg transition hover:opacity-90'

type InlineErrorProps = {
  error: unknown
  title?: string
  onRetry?: () => void
  actions?: ReactNode
  className?: string
  showMeta?: boolean
}

export function InlineError({
  error,
  title = 'Не удалось выполнить действие',
  onRetry,
  actions,
  className,
  showMeta = false,
}: InlineErrorProps) {
  const e = toAppError(error)

  return (
    <Card role="alert" className={cx('p-4', className)}>
      <div className="flex items-start gap-3">
        <div className="text-danger mt-0.5 shrink-0">
          <AlertTriangle className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="text-fg text-sm font-medium">{title}</div>
          <div className="text-fg/90 mt-1 text-sm">{e.message}</div>

          {showMeta ? (
            <div className="text-muted mt-2 space-y-1 text-xs">
              {e.status != null ? <div>HTTP: {e.status}</div> : null}
              <div>code: {e.code}</div>
              {e.requestId ? <div>requestId: {e.requestId}</div> : null}
            </div>
          ) : null}

          {onRetry || actions ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {onRetry ? (
                <button type="button" className={retry} onClick={onRetry}>
                  Повторить
                </button>
              ) : null}

              {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  )
}
