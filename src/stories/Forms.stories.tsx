import type { Meta, StoryObj } from '@storybook/react-vite'

import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Textarea } from '@/shared/ui/textarea'

const meta = {
  title: 'Forms/Field',
  parameters: { layout: 'fullscreen' },
} satisfies Meta
export default meta

export const Controls: StoryObj<typeof meta> = {
  render: () => (
    <div className="mx-auto grid max-w-md gap-5 p-5">
      <p className="text-ui text-muted" id="delivery">
        Адрес доставки
      </p>
      <Field label="Город" hint="Укажите на русском" error="Выберите город из списка">
        <Input
          fullWidth
          id="city"
          name="city"
          aria-describedby="delivery"
          autoComplete="address-level2"
          required
          uiSize="lg"
          size={18}
          placeholder="Город"
        />
      </Field>
      <Field label="Получатель" required>
        <Input fullWidth name="recipient" autoComplete="name" defaultValue="Алексей" />
      </Field>
      <Field label="Регион">
        <Input fullWidth uiSize="sm" disabled defaultValue="Московская область" />
      </Field>
      <Field label="Инструкции" hint="До 200 символов">
        <Textarea name="notes" rows={3} maxLength={200} placeholder="Оставьте у двери" />
      </Field>
      <Field label="Служебное примечание">
        <Textarea disabled uiSize="sm" rows={2} defaultValue="Заполняет курьер" />
      </Field>
    </div>
  ),
}
