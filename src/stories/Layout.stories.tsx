import type { Meta, StoryObj } from '@storybook/react-vite'

import { Card, CardContent, CardFooter, CardHeader } from '@/shared/ui/card'

const meta = { title: 'Layout/Card', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta

export const Narrow: StoryObj<typeof meta> = {
  render: () => (
    <div className="mx-auto max-w-sm p-5">
      <Card>
        <CardHeader>
          <h2 className="text-heading font-heading">Экспорт отчёта</h2>
        </CardHeader>
        <CardContent className="space-y-2">
          <p>В выгрузке собраны данные по всем проектам за выбранный период.</p>
          <code className="text-muted text-ui">
            reports_annual_0123456789abcdef0123456789abcdef0123456789abcdef.csv
          </code>
        </CardContent>
        <CardFooter className="text-ui text-muted">Формат CSV</CardFooter>
      </Card>
    </div>
  ),
}
