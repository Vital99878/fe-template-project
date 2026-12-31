import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { Skeleton } from '../skeleton'
import { Spinner } from '../spinner'

import { Card } from './Card'
import { CardContent } from './CardContent'
import { CardFooter } from './CardFooter'
import { CardHeader } from './CardHeader'

it('сохраняет классы секций, размеры скелетона от родителя и размер индикатора', () => {
  render(
    <Card className="max-w-md" data-testid="card">
      <CardHeader className="flex">Профиль</CardHeader>
      <CardContent className="grid">
        <Skeleton className="h-4 w-32" data-testid="placeholder" />
      </CardContent>
      <CardFooter className="justify-end">
        <Spinner uiSize="lg" label="Загрузка" className="shrink-0" />
      </CardFooter>
    </Card>,
  )

  expect(screen.getByTestId('card')).toHaveClass('bg-card', 'text-card-fg', 'max-w-md')
  expect(screen.getByText('Профиль')).toHaveClass('flex', 'border-b')
  const placeholder = screen.getByTestId('placeholder')
  expect(placeholder).toHaveClass('h-4', 'w-32', 'animate-pulse')
  expect(placeholder.parentElement).toHaveClass('grid')
  const spinner = screen.getByRole('status', { name: 'Загрузка' })
  expect(spinner).toHaveClass('size-icon-lg', 'shrink-0')
  expect(spinner.parentElement).toHaveClass('justify-end', 'border-t')
})
