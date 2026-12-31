# Существующие компоненты и доступность

## Композиция UI · L2

```mermaid
---
config:
  flowchart:
    rankSpacing: 60
    padding: 8
---
flowchart LR
    Root["Корневой маршрут"] --> H["widgets/header · навигация"]
    H --> Switch["features/theme-switch"]
    Root --> R["RouteErrorBoundary"]
    R --> E["ErrorScreen"]
    E --> C["Card и секции"]
    E --> V["buttonClasses"]
    P["ProfileMePage"] --> G["PageQueryGuard"]
    P --> F["Field + Input и Textarea"]
    P --> B["Button"]
    P --> C
    P --> S["Skeleton"]
    I["InlineError"] --> C
    I --> V
    B --> V
    B --> Spin["Spinner"]
    L["LinkAsButton"] --> V
    L --> Spin
    Home["Главная"] --> A["AppLink"]
    A --> D["linkDestination"]
    L --> D
    H -.-> T["Роли Foundations"]
    F -.-> T
    V -.-> T
    C -.-> T
    S -.-> T
    Spin -.-> T
    A -.-> T
```

**Легенда.** Сплошная стрелка означает использование через импорт. Пунктир показывает применение токенов через CSS-классы, в том числе через таблицы стилей.

- **Назначение** — показать состав страницы и общие зависимости действий, полей и обратной связи.
- **Статус** — Действует.
- **Уровень** — L2, родитель — [карта L1](overview.md#карта-l1). Обработка запроса описана в [профиле L2](overview.md#профиль-l2).
- **Реализация** — [корневой маршрут](../../src/routes/__root.tsx), [главная](../../src/routes/index.tsx), [профиль](../../src/pages/profile-me/ui/ProfileMePage.tsx), [граница ошибок](../../src/app/providers/router/RouteErrorBoundary.tsx), [примитивы](../../src/shared/ui/readme.md) и [блоки](../../src/shared/ui/blocks/readme.md).

## Клавиатурная навигация меню · L3

```mermaid
flowchart TD
    K["Кнопка открытия"] -->|Enter, пробел или щелчок| O["Открыть панель"]
    O --> C["Фокус на кнопке закрытия"]
    C -->|Tab| L["Ссылка Home"]
    L -->|Shift+Tab| C
    C -->|Escape или закрыть| X["Закрыть панель"]
    L -->|Escape| X
    L -->|Выбрать Home| R["Перейти на главную"]
    R --> X
    X -->|Вернуть фокус| K
    C -->|Shift+Tab| Out["Закрыть при выходе фокуса"]
    L -->|Tab| Out
    Out --> N["Фокус на соседнем элементе страницы"]
```

**Легенда.** Стрелки показывают действия и переходы фокуса. Кнопка открытия остаётся доступной при закрытой панели.

- **Назначение** — раскрываемая навигация без модальности и ловушки фокуса.
- **Статус** — Действует.
- **Уровень** — L3, родитель — [композиция UI](#композиция-ui--l2).
- **Реализация** — [Header](../../src/widgets/header/Header.tsx) в [корневом маршруте](../../src/routes/__root.tsx).

## Решение и ответственность

- [Header](../../src/widgets/header/Header.tsx) хранит состояние раскрытия. Ссылка Home выбирает маршрут, общая шапка остаётся на странице. После выбора Home фокус возвращается на кнопку открытия, в том числе при повторном выборе текущего маршрута.
- [ProfileMePage](../../src/pages/profile-me/ui/ProfileMePage.tsx) компонует примитивы и передаёт состояние запроса в [PageQueryGuard](../../src/shared/ui/blocks/page-query-guard/PageQueryGuard.tsx). При ошибке граница маршрута показывает [ErrorScreen](../../src/shared/ui/blocks/error-screen/ErrorScreen.tsx).
- [Button](../../src/shared/ui/button/Button.tsx) и [LinkAsButton](../../src/shared/ui/button/LinkAsButton.tsx) разделяют [варианты оформления](../../src/shared/ui/button/buttonClasses.ts). Действие выполняет кнопка, переход выполняет ссылка.

## Правила и инварианты

Импортируйте существующий примитив через его каталог, например `@/shared/ui/field`.
Внутри модуля обращайтесь к соседнему файлу относительным путём. Для составных блоков есть
[единый вход](../../src/shared/ui/blocks/index.ts). Общий [индекс](../../src/shared/ui/index.ts)
сохраняет прежние экспорты. [InlineError](../../src/shared/ui/inline-error/index.ts) остаётся
локальным сообщением с повтором действия и не заменяет страницу при ошибке.

[Field](../../src/shared/ui/field/Field.tsx) сохраняет заданный `id` или создаёт свой через `useId`.
Внешнее описание, подсказка и ошибка читаются в таком порядке. `required` на Field имеет
приоритет над одноимённым атрибутом поля. При ошибке `aria-invalid` получает значение `true`,
без сообщения сохраняется атрибут контрола. См. [Forms](../../src/stories/Forms.stories.tsx)
и [тесты поля](../../src/shared/ui/field/Field.test.tsx).

У [действий](../../src/stories/Actions.stories.tsx) загрузка блокирует повторную активацию.
Button использует нативный `disabled`. Для LinkAsButton и AppLink блокировка передаётся
маршрутизатору. Недоступная ссылка сохраняет роль, исключается из Tab и не имеет `href`.
Для заблокированного внешнего адреса [linkDestination](../../src/shared/ui/link/linkDestination.ts)
передаёт абсолютный URL из `to` через параметр `href` маршрутизатора. Тогда Router учитывает
`disabled` при создании элемента. Внутренний `to` сохраняется для расчёта `isActive`.
При загрузке Button и LinkAsButton сохраняют место подписи, выставляют `aria-busy` и показывают Spinner.

Закрытая панель исключена из навигации и взаимодействия через `inert`. Кнопка сообщает состояние через `aria-expanded` и ссылается на панель через `aria-controls`. При переходе за границу раскрытой панели клавиша Tab или Shift+Tab продолжает обычную навигацию.

На профиле доступную ширину определяет родитель. Внутри CardHeader от неё вычитаются
рамка и отступы. Скелетон ограничен `max-w-full`, а имя переносится через `wrap-anywhere`.
[Card](../../src/shared/ui/card/cardClasses.ts) допускает сжатие внутри сетки и перенос длинного слова.
Это правило действует также для имени файла, сообщения об ошибке и идентификатора запроса.

## Пример и проверки

На главной откройте меню клавишей Enter, перейдите к Home, вернитесь к кнопке закрытия и нажмите Escape. Повторите с переходом из профиля на главную. В обоих случаях фокус должен быть видим на кнопке открытия.

[Тест приложения](../../src/app.test.tsx) проверяет атрибуты и фокус при открытии и закрытии.
[Проверка Chromium](../../scripts/ui.browser.test.mjs) проходит по меню в обе стороны в Light и Dark
на 320, 360 и 1280 px, включая режим сниженного движения. На каждой ширине тест дожидается
ответа `/me` с коротким или длинным именем, сверяет границы скелетонов и ширину документа.

В собранном Storybook [проверка состояний](../../scripts/ui-stories.browser.test.mjs) открывает
[Actions](../../src/stories/Actions.stories.tsx), [Forms](../../src/stories/Forms.stories.tsx),
[Layout](../../src/stories/Layout.stories.tsx) и [Feedback](../../src/stories/Feedback.stories.tsx)
на узком экране. Навигация в Actions использует историю в памяти, повтор в Feedback обновляет
локальный счётчик. Проверка [профиля](overview.md#профиль-l2) отдельно охватывает загрузку,
передачу ошибки границе и успешный ответ после повтора.

## Связанные документы

[Стилизация](styling.md) · [Темизация](theming.md) · [Foundations](foundations.md) · [Проверки доступности](../NFR%20ДЛЯ%20UI,%20UX.md)
