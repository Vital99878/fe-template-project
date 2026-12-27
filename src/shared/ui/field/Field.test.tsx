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

it('сохраняет id и объединяет внешние описания с подсказкой и ошибкой', () => {
  render(
    <>
      <p id="a">Адрес</p>
      <p id="b">Доставка</p>
      <Field label="Город" hint="На русском" error="Выберите город">
        <Input id="city" required aria-describedby="a b" aria-invalid={false} />
      </Field>
    </>,
  )
  const input = screen.getByRole('textbox', { name: 'Город' })
  expect(input).toHaveAttribute('id', 'city')
  expect(input).toBeRequired()
  expect(input).toHaveAttribute('aria-invalid', 'true')
  expect(input).toHaveAccessibleDescription('Адрес Доставка На русском Выберите город')
  expect(screen.getByText('Город')).toHaveAttribute('for', 'city')
  expect(screen.getByText('*')).toHaveAttribute('aria-hidden', 'true')
})

it('сохраняет aria-invalid и отключение поля без текста ошибки', () => {
  render(
    <Field label="Описание" required={false}>
      <Textarea id="about" aria-invalid="true" required disabled />
    </Field>,
  )
  const textarea = screen.getByLabelText('Описание')
  expect(textarea).toHaveAttribute('id', 'about')
  expect(textarea).toHaveAttribute('aria-invalid', 'true')
  expect(textarea).not.toBeRequired()
  expect(textarea).toBeDisabled()
  expect(textarea).not.toHaveAttribute('aria-describedby')
})

it('генерирует разные id и передаёт ошибку invalid в доступное состояние', () => {
  render(
    <>
      <Field label="Город">
        <Input invalid />
      </Field>
      <Field label="Адрес">
        <Textarea invalid />
      </Field>
    </>,
  )
  const [input, textarea] = screen.getAllByRole('textbox')
  expect(input.id).toBeTruthy()
  expect(textarea.id).toBeTruthy()
  expect(input.id).not.toBe(textarea.id)
  for (const control of [input, textarea]) expect(control).toHaveAttribute('aria-invalid', 'true')
})
