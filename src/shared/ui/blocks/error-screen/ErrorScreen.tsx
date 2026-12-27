import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { toAppError } from '@/shared/lib/errors/toAppError'
import { buttonClasses } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'

const retry = buttonClasses()
const secondary = buttonClasses({ variant: 'secondary' })

type ErrorScreenProps = {
  title?: string
  error?: unknown
  onRetry?: () => void
  actions?: ReactNode
}

export function ErrorScreen({
  title = 'Что-то пошло не так',
  error,
  onRetry,
  actions,
}: ErrorScreenProps) {
  const appError = error ? toAppError(error) : null

  return (
    <div className="bg-bg text-fg min-h-dvh">
      <div className="mx-auto max-w-2xl p-6">
        <Card className="p-6">
          <h1 className="text-heading font-heading">{title}</h1>

          <div className="text-ui mt-3 space-y-2">
            <p>{appError?.message ?? 'Не удалось выполнить операцию.'}</p>

            {appError?.status != null ? (
              <p className="text-muted">HTTP: {appError.status}</p>
            ) : null}
            {appError?.code ? <p className="text-muted">code: {appError.code}</p> : null}
            {appError?.requestId ? (
              <p className="text-muted">requestId: {appError.requestId}</p>
            ) : null}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {onRetry ? (
              <button type="button" onClick={onRetry} className={retry}>
                Повторить
              </button>
            ) : null}

            <button type="button" onClick={() => window.location.reload()} className={secondary}>
              Перезагрузить
            </button>

            <Link to="/" className={secondary}>
              На главную
            </Link>

            {actions}
          </div>
        </Card>
      </div>
    </div>
  )
}
