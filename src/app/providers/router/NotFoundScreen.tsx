import { Link } from '@tanstack/react-router'

import { buttonClasses } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'

const homeAction = buttonClasses()

export function NotFoundScreen() {
  return (
    <div className="bg-bg text-fg min-h-dvh">
      <div className="mx-auto max-w-2xl p-6">
        <Card className="p-6">
          <h1 className="text-heading font-heading">Страница не найдена</h1>
          <p className="text-muted text-ui mt-2">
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
