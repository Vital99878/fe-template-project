import { cx } from '@/shared/lib/cx'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Spinner } from '@/shared/ui/spinner'

import { Guide, Section, Values } from './Guide'

const typography = [
  ['display', 'text-display', 'Первый экран'],
  ['heading', 'text-heading font-heading', 'Настройки профиля'],
  ['body', 'text-body', 'Измените имя, которое увидят участники проекта.'],
  ['ui', 'text-ui font-label', 'Отображаемое имя'],
  ['caption', 'text-caption text-muted', 'До 40 символов'],
]

export function TypographyGuide() {
  return (
    <Guide
      title="Типографика"
      intro="Кегль, межстрочный интервал и насыщенность работают вместе. Масштаб первого экрана зависит от размера окна."
    >
      <ul className="divide-border divide-y">
        {typography.map(([role, classes, example]) => (
          <li key={role} className="grid items-center gap-3 py-5 sm:grid-cols-2">
            <p className={classes}>{example}</p>
            <div className="space-y-2">
              <code className="text-ui">{classes}</code>
              <Values names={['--text-' + role, '--text-' + role + '--line-height']} />
            </div>
          </li>
        ))}
      </ul>
      <Section title="Гарнитуры и насыщенность">
        <p className="font-sans">Аа Бб Вв · Aa Bb Cc · 0123456789</p>
        <p className="font-mono">Аа Бб Вв · Aa Bb Cc · 0123456789</p>
        <Values
          names={[
            '--font-sans',
            '--font-mono',
            '--font-weight-body',
            '--font-weight-heading',
            '--font-weight-label',
          ]}
        />
      </Section>
    </Guide>
  )
}

const spacing = [
  'w-1',
  'w-1.5',
  'w-2',
  'w-2.5',
  'w-3',
  'w-4',
  'w-5',
  'w-6',
  'w-8',
  'w-10',
  'w-12',
  'w-16',
]

export function SpacingGuide() {
  return (
    <Guide
      title="Отступы"
      intro="Число в классе умножает базовую единицу. Одна шкала задаёт внутренние отступы, промежутки и ширину полос."
    >
      <Values names={['--spacing']} />
      <ul className="space-y-4">
        {spacing.map((width) => (
          <li key={width} className="flex items-center gap-4">
            <code className="text-ui w-16">{width}</code>
            <div className={cx('bg-primary h-5 rounded-full', width)} />
          </li>
        ))}
      </ul>
      <Section title="p-4 · gap-3">
        <div className="bg-accent flex gap-3 rounded-md p-4">
          {[1, 2, 3].map((key) => (
            <div key={key} className="bg-primary h-10 flex-1 rounded-sm" />
          ))}
        </div>
      </Section>
    </Guide>
  )
}

const surfaces = {
  radius: [
    ['rounded-sm', '--radius-sm', 'Метка'],
    ['rounded-md', '--radius-md', 'Контрол'],
    ['rounded-lg', '--radius-lg', 'Карточка'],
  ],
  shadows: [
    ['shadow-sm', '--shadow-sm', 'Поле и карточка'],
    ['shadow-md', '--shadow-md', 'Выделенный блок'],
    ['shadow-raised', '--shadow-raised', 'Поднятая поверхность'],
    ['shadow-panel', '--shadow-panel', 'Панель'],
  ],
}

export function SurfaceGuide({ kind }: { kind: keyof typeof surfaces }) {
  const radius = kind === 'radius'
  return (
    <Guide
      title={radius ? 'Радиусы' : 'Тени'}
      intro={
        radius
          ? 'Размер скругления зависит от масштаба элемента.'
          : 'Тень подчёркивает высоту поверхности. В тёмной теме граница помогает различить края.'
      }
    >
      <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {surfaces[kind].map(([utility, name, purpose]) => (
          <li key={name} className="min-w-0 space-y-5">
            <div
              className={cx(
                'bg-surface-raised text-surface-fg border-border font-label grid h-36 place-items-center border',
                !radius && 'rounded-lg',
                utility,
              )}
            >
              {purpose}
            </div>
            <code className="text-ui block">{utility}</code>
            <Values names={[name]} />
          </li>
        ))}
      </ul>
    </Guide>
  )
}

export function SizingGuide() {
  return (
    <Guide
      title="Размеры"
      intro="Одинаковый размер выравнивает поле и кнопку. Нажмите Tab, чтобы проверить контур фокуса."
    >
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <Section key={size} title={size}>
          <div className="flex items-center gap-3" data-size={size}>
            <Spinner uiSize={size} className="shrink-0" />
            <Input
              className="min-w-0"
              aria-label={'Поле ' + size}
              placeholder="Проект"
              uiSize={size}
            />
            <Button className="shrink-0" size={size}>
              Открыть
            </Button>
          </div>
          <Values names={['--spacing-control-' + size, '--spacing-icon-' + size]} />
        </Section>
      ))}
      <Section title="Клавиатурный фокус">
        <Values names={['--focus-width', '--focus-offset']} />
      </Section>
    </Guide>
  )
}
