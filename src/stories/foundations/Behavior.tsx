import { useState } from 'react'

import { cx } from '@/shared/lib/cx'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { Spinner } from '@/shared/ui/spinner'

import { Guide, Section, Values } from './Guide'

export function MotionGuide() {
  const [end, setEnd] = useState(false)
  return (
    <Guide
      title="Движение"
      intro="Запустите переход в обе стороны. При снижении движения в системе маркеры перемещаются мгновенно, а загрузка отображается без анимации."
    >
      <Button onClick={() => setEnd(!end)}>{end ? 'Вернуть' : 'Запустить'}</Button>
      <div className="bg-muted-bg max-w-lg space-y-4 rounded-lg p-4">
        {[
          'transition-transform',
          'transition-transform duration-(--duration-panel) ease-(--ease-panel)',
        ].map((transition) => (
          <div className="w-1/2" key={transition}>
            <div
              data-motion
              className={cx('bg-primary h-4 rounded-full', transition, end && 'translate-x-full')}
            />
          </div>
        ))}
      </div>
      <Values
        names={[
          '--default-transition-duration',
          '--default-transition-timing-function',
          '--duration-panel',
          '--ease-panel',
        ]}
      />
      <Section title="Загрузка">
        <div className="flex items-center gap-4">
          <Spinner />
          <Skeleton className="h-control-sm w-48" />
        </div>
        <Values names={['--animate-spin', '--animate-pulse', '--animate-orbit']} />
      </Section>
    </Guide>
  )
}

export function OpacityGuide() {
  return (
    <Guide
      title="Прозрачность"
      intro="Затемнение действует на фон. Текст остаётся на непрозрачной поверхности."
    >
      <Section title="Перекрытие">
        <div className="bg-surface text-surface-fg relative isolate grid h-48 place-items-center overflow-hidden rounded-lg">
          <div className="bg-primary absolute inset-y-0 left-0 w-1/3" />
          <div className="bg-overlay absolute inset-0" />
          <div className="bg-popover text-popover-fg shadow-panel relative rounded-md p-5">
            Поверх фона
          </div>
        </div>
        <Values names={['--opacity-overlay', '--color-overlay']} />
      </Section>
      <Section title="Пульсация заполнителя">
        <div className="flex gap-4">
          <div className="bg-skeleton h-12 flex-1 rounded-md" />
          <div className="bg-skeleton h-12 flex-1 rounded-md opacity-(--opacity-pulse)" />
        </div>
        <Values names={['--opacity-pulse']} />
      </Section>
    </Guide>
  )
}

const layers = [
  ['--z-nav', 'Навигация', 'z-(--z-nav) bg-nav text-on-dark'],
  ['--z-overlay', 'Перекрытие', 'z-(--z-overlay) bg-overlay'],
  ['--z-dialog', 'Диалог', 'z-(--z-dialog) bg-surface-raised text-surface-fg'],
  ['--z-popover', 'Панель', 'z-(--z-popover) bg-popover text-popover-fg'],
  ['--z-toast', 'Уведомление', 'z-(--z-toast) bg-info text-info-fg'],
]

export function LayersGuide() {
  return (
    <Guide
      title="Слои"
      intro="Уровни действуют внутри одного контекста наложения. Каждый следующий слой перекрывает край предыдущего."
    >
      <div className="isolate flex max-w-lg flex-col">
        {layers.map(([name, label, classes], index) => (
          <div
            key={name}
            data-layer={name}
            style={{ marginInlineStart: 'calc(var(--spacing) * ' + index + ' * 4)' }}
            className={cx('shadow-raised relative -mt-4 h-20 rounded-md p-4 first:mt-0', classes)}
          >
            <span className="bg-card text-card-fg text-ui rounded-sm px-2 py-1">{label}</span>
          </div>
        ))}
      </div>
      <Values names={layers.map(([name]) => name)} />
    </Guide>
  )
}

const thresholds = [
  ['База', 'sm:hidden'],
  ['sm', 'hidden sm:inline md:hidden'],
  ['md', 'hidden md:inline lg:hidden'],
  ['lg', 'hidden lg:inline xl:hidden'],
  ['xl', 'hidden xl:inline'],
]

export function BreakpointsGuide() {
  return (
    <Guide
      title="Адаптивность"
      intro="Изменяйте ширину превью. Сетка начинается с одной колонки. Каждый порог добавляет ещё одну. Tailwind создаёт медиазапросы при сборке."
    >
      <p className="font-label">
        Текущий диапазон ·{' '}
        {thresholds.map(([name, classes]) => (
          <span className={classes} key={name}>
            {name}
          </span>
        ))}
      </p>
      <div
        data-grid
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
      >
        {thresholds.map(([name], index) => (
          <div key={name} className="bg-accent text-accent-fg rounded-md p-4">
            {index + 1}
          </div>
        ))}
      </div>
      <Values names={thresholds.slice(1).map(([name]) => '--breakpoint-' + name)} />
    </Guide>
  )
}
