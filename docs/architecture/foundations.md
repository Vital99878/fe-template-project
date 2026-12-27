# Foundations · основы дизайн-системы

## От шкал до интерфейса · L2

```mermaid
flowchart TD
    Entry["styles/index.css"] -.->|импорт| Tokens["tokens/index.css"]
    Entry -.->|импорт| Base["base.css"]
    Entry -.->|импорт| TW["Tailwind CSS"]
    Tokens --> Build["Сборка Tailwind"]
    TW --> Build
    Base --> Build
    Build --> Rules["Утилиты и CSS-переменные"]
    Rules --> Palette["Шкалы Tailwind и проекта"]
    Palette --> Light["Светлые значения · @theme"]
    Palette --> Dark["Переопределения · html.dark"]
    Light --> Roles["Роли в документе"]
    Dark --> Roles
    AppTheme["Тема приложения"] ==>|html приложения| Roles
    Preview["Панель Storybook"] ==>|html превью| Roles
    Roles --> Styles["Вычисленные стили"]
    Rules -->|классы| Styles
    Styles --> UI["Приложение"]
    Styles --> Stories["Истории компонентов"]
    Styles -->|getComputedStyle| Catalog["Foundations"]
```

**Легенда.** Пунктир ведёт от файла к импорту, тонкая стрелка показывает передачу данных или значений, толстая — выбор темы. Браузер вычисляет стили отдельно в каждом документе.

- **Назначение** — менять оформление приложения и Storybook из общего каталога CSS.
- **Статус** — Действует.
- **Уровень** — L2. Родительская схема — [карта L1](overview.md#карта-l1). Связанные подсистемы — [темизация](theming.md) и [стилизация](styling.md).

## Независимость фонов · L3

```mermaid
flowchart TD
    N["Нейтральная шкала"] --> C["--color-card"]
    N --> I["--color-field"]
    N --> B["--color-secondary"]
    C -->|bg-card| Card["Card"]
    I -->|bg-field| Fields["Input и Textarea"]
    B -->|bg-secondary| V["buttonClasses · secondary"]
    V --> Btn["Button"]
    V --> Link["LinkAsButton"]
```

Родитель — [схема L2](#от-шкал-до-интерфейса--l2). Стрелки показывают, как значения доходят до элементов через классы.

## Решение и ответственность

Шкалы поставляют значения, роли описывают назначение, компоненты выбирают роли типизированными вариантами. Изменение карточки не должно менять поле или вторичное действие.

| Слой       | Ответственность                                                          | Реализация                                                                                                                                                                  |
| ---------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Шкалы      | Нейтральные и цветные оттенки Tailwind, шрифты, единицы и уровни проекта | [Общий вход](../../src/app/styles/index.css), [каталог токенов](../../src/app/styles/tokens/index.css)                                                                      |
| Роли       | Сопоставить назначение со значениями в каждом документе                  | [Общие и светлые значения](../../src/app/styles/tokens/colors.css), [тёмные](../../src/app/styles/tokens/colors-dark.css), [базовые правила](../../src/app/styles/base.css) |
| Компоненты | Выбрать готовые пары по варианту и состоянию                             | [Card](../../src/shared/ui/card/cardClasses.ts), [поля](../../src/shared/ui/controlStyles.ts), [действия](../../src/shared/ui/button/buttonClasses.ts)                      |

[Страница](../../index.html) и [превью](../../.storybook/preview.ts) подключают один вход.
Tailwind при сборке находит полные имена классов и создаёт правила. Локальные блоки
`@theme static` сохраняют публичные переменные, даже если на них нет утилиты в приложении.
Вся палитра Tailwind при этом не включается принудительно. Для параметров без собственной
утилиты, например толщины фокуса, достаточно `:root`.

Браузер разрешает `var()` на элементе с учётом каскада. В приложении класс `html.dark`
устанавливают ранний скрипт и провайдер, в iframe — декоратор Storybook.
Смена темы меняет значения ролей без пересборки. Пороги медиазапросов Tailwind,
наоборот, подставляет при сборке. Правка переменной в DevTools не передвинет границу сетки.

## Правила

Сначала найдите роль по назначению. Общий оттенок берите из шкалы, например
`--color-zinc-900`. Не связывайте `--color-secondary` или `--color-field` с
`--color-card`. Для новой независимой роли определите потребителя, фон, содержимое и состояния.

- В [colors.css](../../src/app/styles/tokens/colors.css) задайте пары и состояния.
  В [colors-dark.css](../../src/app/styles/tokens/colors-dark.css) переопределите те же имена.
  Например, палитру главного действия меняйте сразу для `primary`, `primary-fg`, `primary-hover` и `primary-active`.
- Шапка и стартовый экран остаются тёмными. `header`, `nav`, `nav-accent`, `nav-active`, `on-dark`,
  `link-on-dark`, `welcome` и `code` наследуются из общей темы. У обычных ссылок свои `link`, `link-hover`, `link-visited`.
- Для каждого статуса (`success`, `warning`, `danger`, `info`) используйте `-fg` на насыщенной заливке,
  `-text` и `-border` на мягком фоне `-bg`. Рамка невалидного поля совпадает с текстом ошибки
  `danger-text`. Контур фокуса виден одновременно с ней.
- `selected` обозначает устойчивый выбор. Нажатие и наведение кратковременны.
  Блокировка имеет собственную пару. При загрузке скрывается только содержимое кнопки под индикатором.
  Прозрачность скелетона и затемнение не меняют цвет текста страницы.

### Настройки проекта

| Где менять                                                                                                   | Что меняется                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Типографика](../../src/app/styles/tokens/typography.css)                                                    | `font-sans`, `font-mono`, кегль и интерлиньяж `display`, `heading`, `body`, `ui`, `caption`. Насыщенность `body`, `label`, `heading`                                          |
| [Отступы](../../src/app/styles/tokens/spacing.css)                                                           | `--spacing` умножается на шаг `p-*`, `gap-*`, `space-*`. Для компоновки используйте 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16. Ноль сбрасывает отступ                         |
| [Размеры](../../src/app/styles/tokens/sizing.css)                                                            | Высоты `h-control-*` и иконки `size-icon-*` с уровнями sm/md/lg, толщина и отступ контура                                                                                     |
| [Радиусы](../../src/app/styles/tokens/radius.css) и [тени](../../src/app/styles/tokens/shadows.css)          | `--radius-md` задаёт скругление кнопок и полей, `--radius-lg` — карточек. Тени sm/md для обычных блоков, raised/panel для шапки и меню                                        |
| [Движение](../../src/app/styles/tokens/motion.css) и [прозрачность](../../src/app/styles/tokens/opacity.css) | Обычный переход, выезд [меню](../../src/components/Header.tsx), анимации загрузки и логотипа. При снижении движения убираются переходы и анимации. Затемнение зависит от темы |
| [Слои](../../src/app/styles/tokens/z-index.css)                                                              | В одном контексте снизу вверх идут навигация, затемнение, диалог, панель, уведомление                                                                                         |
| [Пороги](../../src/app/styles/tokens/breakpoints.css)                                                        | Начните с одной колонки, затем добавляйте `sm:grid-cols-2`, `md:grid-cols-3`, `lg:grid-cols-4`, `xl:grid-cols-5`                                                              |

### Витрина Storybook

Запустите `pnpm storybook` и откройте [Foundations → Colors](../../src/stories/foundations/Colors.tsx).
[Storybook](../../.storybook/main.ts) находит [истории](../../src/stories/foundations/Foundations.stories.tsx)
под `src/`. [Витрина](../../src/stories/foundations/Guide.tsx) читает `getComputedStyle` корня iframe.
После применения темы декоратором она обновляет подписи по изменению `data-theme`.
Приложение не импортирует каталог историй.

При добавлении роли включите в [группу образцов](../../src/stories/foundations/colorRoles.ts)
полное имя класса, парный класс и назначение. Значение берётся из CSS. Для декора без текста
указывайте `null` и обоснуйте исключение в [тесте полноты](../../src/stories/foundations/colorRoles.test.ts).
Переключите Light → Dark → Light. Сверьте образцы и карточку с полем, ссылкой и кнопками.

Остальные истории показывают работу общих параметров.

- [Typography, Spacing, Radius, Shadows и Sizing](../../src/stories/foundations/Scales.tsx)
  показывают текст, шаги шкалы, края поверхностей и высоты реальных контролов.
- В [Motion, Opacity, Layers и Breakpoints](../../src/stories/foundations/Behavior.tsx)
  запустите переход до и после включения сниженного движения, сравните затемнение в обеих
  темах, порядок слоёв и число колонок при изменении ширины превью. Диалог и уведомление
  здесь демонстрируют уровни наложения и не входят в API компонентов.

## Инварианты

- Новая палитра не требует изменения JSX или вызова `useTheme` в компонентах.
- При изменении одного фона на L3 меняются только его потребители. Высота Button и Input одного размера совпадает.
- В обеих темах контраст текста и ссылок с фоном не ниже 4,5:1. У контура относительно окружения минимум 3:1.

## Пример и проверки

Чтобы перекрасить вторичное действие, задайте `--color-secondary` оттенком шкалы проекта.
Подберите к нему `--color-secondary-fg`, проверьте его на `secondary-hover` и `secondary-active`.
Повторите в тёмной теме. [buttonClasses](../../src/shared/ui/button/buttonClasses.ts) уже выбирает
`bg-secondary text-secondary-fg` для [Button](../../src/shared/ui/button/Button.tsx) и
[LinkAsButton](../../src/shared/ui/button/LinkAsButton.tsx).

```tsx
<Card className="grid gap-3 p-4">
  <Input aria-label="Проект" />
  <Button variant="secondary">Отменить</Button>
</Card>
```

Проверьте состояния кнопок в [Matrix](../../src/shared/ui/button/Button.stories.tsx)
и поля на [Card/Theme](../../src/shared/ui/card/Card.stories.tsx). Сверьте Light и Dark,
наведение, нажатие, Tab и ошибку ввода. [Тесты кнопки](../../src/shared/ui/button/Button.test.tsx)
и [поля](../../src/shared/ui/field/Field.test.tsx) входят в `pnpm run test:app`.

## Связанные документы

[Обзор](overview.md) · [Принципы](principles.md) · [Стилизация](styling.md) · [Темизация](theming.md)
