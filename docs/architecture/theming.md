# Темизация и дизайн-токены · L2

```mermaid
---
config:
  flowchart:
    rankSpacing: 34
    padding: 8
---
flowchart TD
    Switch["ThemeSwitch · выбор пользователя"] -->|setMode| Provider["ThemeProvider · mode"]
    Provider -->|сохранить выбор| Store["localStorage · theme:mode"]
    Store -->|при монтировании| Provider
    Store -->|до React| Early["index.html · ранний скрипт"]
    OS["ОС · matchMedia"] -->|system| Early
    OS -->|system · подписка| Resolve["useResolvedTheme"]
    Provider --> Resolve
    Resolve -->|resolved| Apply["ThemeProvider · applyTheme"]
    Early --> Root["html.dark · data-theme"]
    Apply --> Root
    Root -.-> CSS["tokens.css · @theme и html.dark<br/>color-scheme"]
    CSS -.-> UI["UI · классы Tailwind"]
```

**Легенда.** Сплошные стрелки показывают передачу данных и применение темы. Пунктир показывает, как CSS выбирает значения для интерфейса.

- **Назначение** — сохранить выбор пользователя и показать согласованные цвета с первого отображения.
- **Статус** — действует.
- **Уровень** — L2.
- **Родительская схема** — [карта L1](overview.md#карта-l1).

## Решение и ответственность

`mode` хранит выбор пользователя (`system`, `light`, `dark`). `resolved` всегда равен `light` или `dark`.
Отдельное состояние для результата не требуется. В режиме System React получает актуальное значение
через `useSyncExternalStore`. Обработчик события ОС только уведомляет React.

| Блок          | Ответственность и состояние                                                                             | Код                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Загрузка      | Прочитать режим до старта приложения, установить класс и атрибут, подключить CSS без ожидания модуля JS | [index.html](../../index.html)                                                                          |
| Приложение    | Хранить `mode`, при выборе сохранять его, применять `resolved` в `useLayoutEffect` перед отрисовкой     | [App](../../src/app/App.tsx), [ThemeProvider](../../src/app/providers/theme/ThemeProvider.tsx)          |
| Общий модуль  | Единый контекст, типы, хук, доступ к хранилищу, подписка на ОС и применение темы к документу            | [Публичный API](../../src/shared/lib/theme/index.ts), [реализация](../../src/shared/lib/theme/theme.ts) |
| Переключатель | Читать `mode` для `aria-pressed` и вызывать `setMode` через `useTheme()`                                | [ThemeSwitch](../../src/features/theme-switch/ThemeSwitch.tsx)                                          |
| Стили         | Связать классы Tailwind с семантическими цветами и задать `color-scheme` для встроенных элементов       | [index.css](../../src/app/styles/index.css), [tokens.css](../../src/app/styles/tokens.css)              |

## Правила

- Подключайте провайдер в `app`. Переключатель импортирует `@/shared/lib/theme`. Обычным компонентам достаточно классов.
- Чтобы сменить палитру, откройте только [tokens.css](../../src/app/styles/tokens.css). В `@theme` задайте светлые значения, в `html.dark` переопределите те же роли для тёмной темы. Меняйте фон и текст вместе, например `--color-primary` и `--color-primary-fg`. Сверяйте контраст после изменения.
- При изменении ключа или режимов синхронизируйте встроенный скрипт и общий модуль. Скрипт выполняется синхронно и не ждёт импорта React.

## Инварианты

- Отсутствующий или неизвестный режим и ошибка чтения означают `system`. Без `matchMedia` системная тема светлая. Ошибка записи оставляет выбор в памяти.
- Смена ОС обновляет `resolved` только в System. Выбранной остаётся кнопка System, в хранилище записывается `system`. Ручной режим снимает подписку, возврат к System сразу считывает настройку ОС.
- Контекст, класс `dark`, атрибут `data-theme` и CSS `color-scheme` согласованы. До запуска React и после него при одинаковых входных данных фон совпадает.

## Пример и проверки

```tsx
<div className="bg-card text-card-fg p-4">
  <button type="button" className="bg-primary text-primary-fg rounded-md px-4 py-2">
    Сохранить
  </button>
</div>
```

- [Тесты провайдера](../../src/app/providers/theme/ThemeProvider.test.tsx) запускаются через `pnpm run test:app`. Они проверяют смену ОС в обе стороны, ручной выбор, повторное монтирование в StrictMode и сбои хранилища.
- После [установки Chromium](../../README.md#проверки-и-сборка) и `pnpm run build` запустите `node --test scripts/theme.browser.test.mjs`. [Проверка Playwright](../../scripts/theme.browser.test.mjs) задерживает JS и сравнивает документ до и после монтирования, в том числе при перезагрузке.

## Связанные документы

[Стилизация UI](styling.md) · [Принципы](principles.md) · [Обзор приложения](overview.md)
