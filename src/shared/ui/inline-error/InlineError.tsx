import { AlertTriangle } from 'lucide-react'
import type { ReactNode } from 'react'

import { cx } from '@/shared/lib/cx'
import { toAppError } from '@/shared/lib/errors/toAppError'
import { buttonClasses } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'

const retry = buttonClasses({ size: 'sm' })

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
        <div className="bg-danger-bg text-danger-text border-danger-border shrink-0 rounded-sm border p-1">
          <AlertTriangle className="size-icon-md" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="text-ui font-label">{title}</div>
          <div className="text-ui mt-1">{e.message}</div>

          {showMeta ? (
            <div className="text-muted text-caption mt-2 space-y-1">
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
