import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { Input } from '../input'
import { Textarea } from '../textarea'

import { Field } from './Field'

it('связывает подпись, внешнее описание, подсказку и ошибку с полем', () => {
  render(
    <>
      <p id="context">Адрес доставки</p>
      <Field label="Город" required hint="На русском" error="Укажите город" className="self-end">
        <Input size={12} uiSize="lg" invalid aria-describedby="context" className="max-w-md" />
      </Field>
    </>,
  )

  const input = screen.getByRole('textbox', { name: /Город/ })
  expect(input).toHaveAccessibleDescription('Адрес доставки На русском Укажите город')
  expect(input).toBeRequired()
  expect(input).toHaveAttribute('aria-invalid', 'true')
  expect(input).toHaveAttribute('size', '12')
  expect(input).toHaveClass(
    'h-control-lg',
    'max-w-md',
    'border-danger-text',
    'aria-invalid:border-danger-text',
  )
  expect(input).not.toHaveClass('w-full')
})

it('сохраняет нативные атрибуты и прежнюю ширину Textarea при fullWidth=false', () => {
  render(
    <Field label="Описание" hint="Необязательно">
      <Textarea uiSize="sm" rows={4} fullWidth={false} className="max-w-lg" />
    </Field>,
  )
  const field = screen.getByLabelText('Описание')
  expect(field).toHaveAccessibleDescription('Необязательно')
  expect(field).not.toHaveAttribute('aria-invalid')
  expect(field).toHaveAttribute('rows', '4')
  expect(field).toHaveClass('min-h-20', 'w-full', 'max-w-lg', 'border-field-border')
})
