# Составные блоки shared/ui/blocks

Блоки управляют общими состояниями страницы. Доменный запрос, его ключ и содержимое
при успешной загрузке задаёт страница. Внешний импорт проходит через [index.ts](index.ts).

```tsx
import { ErrorScreen, PageQueryGuard } from '@/shared/ui/blocks'
```

- [PageQueryGuard](page-query-guard/PageQueryGuard.tsx) принимает результат запроса.
  При ожидании он показывает `loading`, при успехе вызывает `children(data)`.
  При ошибке добавляет переданный `queryKey` в `__queryKey` и выбрасывает ошибку.
- [ErrorScreen](error-screen/ErrorScreen.tsx) показывает сообщение и доступные действия.
  Обработчик повтора передаёт вызывающая граница. [RouteErrorBoundary](../../../app/providers/router/RouteErrorBoundary.tsx)
  при наличии ключа ждёт точечной инвалидации и сбрасывает ошибку маршрута.
  Без ключа обработчик сразу сбрасывает ошибку маршрута, сохраняя состояние кеша.
- Если остальная часть страницы остаётся доступной, используйте [InlineError](../inline-error/index.ts)
  из `@/shared/ui/inline-error`. В [Feedback/Status](../../../stories/Feedback.stories.tsx)
  показан повтор локального действия без сетевого запроса.

[Схема профиля](../../../../docs/architecture/overview.md#профиль-l2) · [Композиция UI](../../../../docs/architecture/ui-components.md) · [Браузерный тест загрузки, ошибки и повтора](../../../../scripts/ui.browser.test.mjs)
