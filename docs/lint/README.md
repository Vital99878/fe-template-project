# Каталог правил ESLint

[Структура и импорты](architecture.md) · [Типобезопасность](type-safety.md) · [React Hooks](react-hooks.md) · [Запуск проверок](checks.md) ·
[Принципы](principles.md) · [Исключения](exceptions.md) · [Шаблон карточки](rule-template.md)

Для ошибок хуков сначала определите [владельца состояния](../architecture/react-state.md).
[Таблица React Hooks](react-hooks.md#область-и-строгость) связывает ID с уровнем,
нарушением, исправлением и исполняемым примером. Для истории сверяйте итог после пресета Storybook.

## Как проверить импорт Button

В [профиле](../../src/pages/profile-me/ui/ProfileMePage.tsx) используйте публичный вход.

```tsx
import { Button } from '@/shared/ui/button'
```

При замене на `import { Button } from '@/shared/ui/button/Button'` TypeScript по-прежнему
видит экспорт. Зато страница начинает зависеть от имени внутреннего файла.
`boundaries/dependencies` показывает тот же дефект при относительном или динамическом импорте.
См. [пример с Button](architecture.md#пример-с-button) и [каталог проверок](architecture.md#как-читать-ошибку-eslint).

## Где найти настройку

1. Выберите **файл потребителя**. [Flat Config](../../eslint.config.js) объединяет подходящие
   блоки по порядку. Пресеты TanStack, React Hooks и Storybook задают наборы правил.
   Проект добавляет сортировку и [архитектурные ограничения](../../eslint/architecture.js).
2. Для страницы и обёртки `project/query-imports` включено с одинаковым уровнем `error`.
   [Точные разрешения](../architecture/http-api.md#кто-может-импортировать-tanstack-query-напрямую)
   определяют, где доступно каждое имя. `no-restricted-imports` ограничивает пути,
   `simple-import-sort/imports` отвечает за порядок строк.
3. Проверьте ID и уровень сообщения. `0` выключает правило, `1` предупреждает, `2` даёт ошибку.
   Отдельно различайте отсутствие настройки и исключение всего файла.

```bash
pnpm exec eslint --print-config src/pages/profile-me/ui/ProfileMePage.tsx
pnpm exec eslint --print-config src/shared/api/reactQuery.ts
pnpm run test:boundaries
pnpm run check
```

В PowerShell 7 для разбора JSON с ключами разного регистра используйте `ConvertFrom-Json -AsHashtable`.
Проверять только сортировку через `--fix` недостаточно. Воспроизведите нарушение и исправление
на одном потребителе, как в [тестах FSD](../../scripts/fsd-boundaries.test.mjs).
