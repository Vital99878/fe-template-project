# Существующие компоненты и доступность

## Композиция UI · L2

```mermaid
---
config:
  flowchart:
    rankSpacing: 30
    padding: 8
---
flowchart LR
    Root["Корневой маршрут"] --> H["Header · навигация"]
    Root --> R["RouteErrorBoundary"]
    R --> E["ErrorScreen"]
    P["ProfileMePage"] --> G["PageQueryGuard"]
    P --> F["Field + Input и Textarea"]
    P --> B["Button"]
    P --> C["Card и секции"]
    P --> S["Skeleton"]
    E --> C
    I["InlineError"] --> C
    E --> V["buttonClasses"]
    I --> V
    B --> V
    B --> Spin["Spinner"]
    L["LinkAsButton"] --> V
    Home["Главная"] --> A["AppLink"]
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
- **Реализация** — [Header](../../src/components/Header.tsx) в [корневом маршруте](../../src/routes/__root.tsx).

## Решение и ответственность

- [Header](../../src/components/Header.tsx) хранит состояние раскрытия. Ссылка Home выбирает маршрут, общая шапка остаётся на странице. После выбора Home фокус возвращается на кнопку открытия, в том числе при повторном выборе текущего маршрута.
- [ProfileMePage](../../src/pages/profile-me/ui/ProfileMePage.tsx) компонует примитивы и передаёт состояние запроса в [PageQueryGuard](../../src/shared/ui/blocks/page-query-guard/PageQueryGuard.tsx). При ошибке граница маршрута показывает [ErrorScreen](../../src/shared/ui/blocks/error-screen/ErrorScreen.tsx).
- [Button](../../src/shared/ui/button/Button.tsx) и [LinkAsButton](../../src/shared/ui/button/LinkAsButton.tsx) разделяют [варианты оформления](../../src/shared/ui/button/buttonClasses.ts). Действие выполняет кнопка, переход выполняет ссылка.

## Правила и инварианты

Закрытая панель исключена из навигации и взаимодействия через `inert`. Кнопка сообщает состояние через `aria-expanded` и ссылается на панель через `aria-controls`. При переходе за границу раскрытой панели клавиша Tab или Shift+Tab продолжает обычную навигацию.

## Пример и проверки

На главной откройте меню клавишей Enter, перейдите к Home, вернитесь к кнопке закрытия и нажмите Escape. Повторите с переходом из профиля на главную. В обоих случаях фокус должен быть видим на кнопке открытия.

[Тест приложения](../../src/app.test.tsx) проверяет атрибуты и фокус при открытии и закрытии.
[Проверка Chromium](../../scripts/ui.browser.test.mjs) проходит по меню в обе стороны в Light и Dark
на 320, 360 и 1280 px, включая режим сниженного движения.

## Связанные документы

[Стилизация](styling.md) · [Темизация](theming.md) · [Foundations](foundations.md) · [Проверки доступности](../NFR%20ДЛЯ%20UI,%20UX.md)
