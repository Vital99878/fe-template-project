# Стилизация компонентов UI · L2

```mermaid
flowchart TD
    B["Button"] --> F["buttonClasses(options)"]
    L["LinkAsButton"] --> F
    E["Действия на экранах ошибок"] --> F
    F --> C["cx"]
    B -->|содержимое| C
    L -->|содержимое| C
    B -.->|className| DOM["Элемент в браузере"]
    L -.->|className| DOM
    E -.->|className| DOM
    CSS["index.css · Tailwind"] -.->|правила классов| DOM
    T["tokens/index.css · роли"] -.->|CSS-переменные| DOM
    M["index.html · ThemeProvider"] -.->|html.dark| T
    S["Декоратор Storybook"] -.->|html.dark в iframe| T
```

Сплошные стрелки — вызовы TypeScript. Пунктир показывает, как браузер получает классы,
правила и значения цветов. [Входной CSS](../../src/app/styles/index.css) подключает Tailwind и
[токены](../../src/app/styles/tokens/index.css) и [базовые стили](../../src/app/styles/base.css). Класс `dark` на `html` задаёт [ранний скрипт](../../index.html),
затем его обновляет [ThemeProvider](../../src/app/providers/theme/ThemeProvider.tsx).
В Storybook ту же роль выполняет [декоратор превью](../../.storybook/preview.ts).
Выбор режима показан на [схеме темизации L2](theming.md), путь от шкал до компонентов — в [Foundations](foundations.md).
Например, фон `bg-primary` зависит от `--color-primary`.
Кнопка не читает тему и не импортирует CSS. На [карте L1](overview.md#карта-l1) показано,
где приложение подключает провайдер темы.

## Где менять стили

- Оставляйте в JSX наглядную компоновку — `flex`, `grid`, колонки, выравнивание, ширину,
  короткие адаптивные правила. Расстояния между компонентами задаёт родитель.
- Длинное или повторяющееся оформление храните в константах рядом с компонентом.
  Называйте части по смыслу, например `content`, `label`, `loader`.
  Для постоянной строки не нужны функция или дополнительный элемент.
- Варианты, размеры и состояния собирайте в типизированной функции. Таблицы объявляйте
  на уровне модуля. Используйте `keyof typeof` или `satisfies Record<…>` и полные имена
  классов, чтобы Tailwind мог их обнаружить.
- [Общий cx](../../src/shared/lib/cx.ts) соединяет строки и пропускает `false`, `null`, `undefined`.
  Сохраняйте внешний `className`. Сложный `rootClass` вычисляйте до `return`.
  Выбирайте высоту через `size` или `uiSize` — `cx` оставит и `h-control-sm`, и `h-control-md`, если передать оба.
- Для цветов выбирайте семантические пары, например `bg-card text-card-fg`. Сложные селекторы,
  анимации и перестроение сетки можно вынести в соседний `.module.css`.
  Общие стили и токены остаются в [src/app/styles](../../src/app/styles).
- Для ссылок и клавиатурного фокуса используйте [отдельные роли](theming.md#правила).
  Оставляйте место вокруг элемента, чтобы соседние элементы не перекрывали контур `:focus-visible`.

## Пример из Button

Раньше оболочка содержимого собирала строку прямо в JSX.

```tsx
<span
  className={
    'inline-flex max-w-full min-w-0 items-center justify-center gap-2' +
    (isLoading ? ' opacity-0' : '')
  }
>
  {/* Иконки и подпись */}
</span>
```

Теперь [Button](../../src/shared/ui/button/Button.tsx) оставляет содержимое в потоке при загрузке.
Иконка загрузки располагается поверх него, поэтому ширина сохраняется.

```tsx
const content = 'inline-flex max-w-full min-w-0 items-center justify-center gap-2'
```

```tsx
<span className={cx(content, isLoading && 'opacity-0')}>{/* Иконки и подпись */}</span>
```

## Как добавить вариант

[Button](../../src/shared/ui/button/Button.tsx) и [LinkAsButton](../../src/shared/ui/button/LinkAsButton.tsx)
используют [buttonClasses](../../src/shared/ui/button/buttonClasses.ts).
Ту же функцию вызывают [ErrorScreen](../../src/shared/ui/blocks/error-screen/ErrorScreen.tsx),
[InlineError](../../src/shared/ui/inline-error/InlineError.tsx) и [NotFoundScreen](../../src/app/providers/router/NotFoundScreen.tsx).
Например, для нового варианта `outline` добавьте в `variants` строку
`outline: 'border border-border-strong bg-transparent text-fg hover:bg-accent hover:text-accent-fg active:bg-accent-hover'`.
Тип `ButtonVariant` расширится автоматически. Это пример будущего варианта.
Добавьте его в [Matrix](../../src/shared/ui/button/Button.stories.tsx) и проверьте обе темы.

## Инварианты и проверки

- По умолчанию используются `primary` и `md`. При одновременных `disabled` и `isLoading`
  видна загрузка, действие заблокировано. Ссылка не переходит по адресу.
  [Тесты кнопки](../../src/shared/ui/button/Button.test.tsx) запускаются через `pnpm run test:app`.
- Запустите `pnpm run test:storybook`, затем `pnpm storybook`. Проверьте `Playground` и `Matrix`
  на узком и широком экране. В панели Storybook переключите Light → Dark, смените историю
  и верните Light. Сверьте фон, фокус с клавиатуры, длинную подпись, размеры и загрузку.
  В [Card/Theme](../../src/shared/ui/card/Card.stories.tsx) проверьте ссылки и поле с ошибкой.
  [Браузерная проверка тем](theming.md#пример-и-проверки) отдельно проверяет работу панели.

[Правила UI](../../src/shared/ui/readme.md) · [Доступность](../NFR%20ДЛЯ%20UI,%20UX.md)
