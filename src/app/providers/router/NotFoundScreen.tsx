import { Link } from '@tanstack/react-router'

import { Card } from '@/shared/ui/card'

const homeAction =
  'inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-fg transition hover:opacity-90'

export function NotFoundScreen() {
  return (
    <div className="bg-bg text-fg min-h-dvh">
      <div className="mx-auto max-w-2xl p-6">
        <Card className="p-6">
          <h1 className="text-xl font-semibold">Страница не найдена</h1>
          <p className="text-muted mt-2 text-sm">
            Похоже, такого адреса нет. Проверь URL или вернись на главную.
          </p>

          <div className="mt-6">
            <Link to="/" className={homeAction}>
              На главную
            </Link>
          </div>
        </Card>
      </div>
    </div>
  )
}
