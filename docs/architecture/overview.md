# Архитектура приложения

> Архитектурные ограничения должны автоматически контролироваться там, где их можно однозначно формализовать. Соблюдение архитектуры не должно зависеть исключительно от памяти, опыта и дисциплины разработчика.

[Работа агента](#как-агент-работает-с-проектом) · [Ревью изменений](change-review.md) · [Проверки в CI](#проверки-в-ci)

[Pages First](pages-first.md) помогает решить, что оставить на странице и что вынести в отдельный модуль.
[Структура FSD и разрешённые зависимости](../lint/architecture.md) помогают выбрать место
для файла, проверить направление импорта и найти правило по сообщению ESLint.
[Выбор публичного входа](../lint/architecture.md#l3-как-выбрать-точку-входа)
объясняет границы слайсов, модулей shared и исключения для сборки.
[Модель сущности и модель фичи](entity-model.md) объясняет, кто проверяет имя пользователя
и кто хранит черновик во время редактирования.
[Проверка DTO и исключений](../lint/type-safety.md) показывает, где достаточно компилятора
и когда нужно проверить поля во время выполнения.
[Выбор состояния React](react-state.md) помогает отделить вычисление при рендере
от обработки события и подписки.

Карта показывает, как приложение запускается в браузере и получает данные для `/profile/me`.
[HTTP-запросы и границы shared/api](http-api.md) показывают путь чтения и изменения данных.
[Инкапсуляция модулей](encapsulation.md) объясняет, почему страница видит хук, а `request` остаётся внутри `shared/api`.
Ниже разобран [повторный запрос после ошибки](#профиль-l2).

## Карта L1

```mermaid
---
config:
  flowchart:
    rankSpacing: 28
    padding: 8
---
flowchart TD
    Boot["main.tsx · bootstrap<br/>initApi()"] -->|"DEV и VITE_MSW=on"| Start["startMsw() · virtual:msw<br/>await network.enable()"]
    Boot -->|иначе| App["App · ThemeProvider<br/>QueryProvider<br/>AppErrorBoundary"]
    Start -->|перехват включён| App
    App --> Router["RouterProvider<br/>TanStack Router"]
    Router -->|"Outlet · /profile/me"| Page["Интерфейс · ProfileMePage"]
    Page <-->|useApiQuery| Query["TanStack Query<br/>Состояние · QueryClient"]
    Query <-->|queryFn| Client["request → httpClient<br/>Axios"]
    Client <-->|без перехвата| Server["Сервер API"]
    Client <-->|"перехват GET /me"| Mock["MSW · handlers"]
    Page -.->|endpoints.auth.me| Registry["Typed Endpoint Registry"]
    Mock -.->|endpoints.auth.me| Registry
```

**Легенда.** Сплошная стрелка показывает следующий шаг. Двусторонняя — вызов и возврат данных
или ошибки. Пунктир идёт от потребителя к контракту, который он использует.

В [main.tsx](../../src/main.tsx) вызов `initApi()` подключает [нормализацию ошибок Axios](../../src/shared/api/normalizeError.ts).
Только при `import.meta.env.DEV && import.meta.env.VITE_MSW === 'on'` приложение динамически
загружает [модуль MSW](../../src/shared/api/msw/index.ts) и ждёт завершения `startMsw()`.
[Плагин msw()](../../vite.config.ts) предоставляет `virtual:msw`. Из него [start.ts](../../src/shared/api/msw/start.ts)
импортирует `network`, регистрирует обработчики через `network.configure()` и дожидается
`network.enable()` до рендера `App`. См. [схему запуска MSW и сценарии](../msw.md).

При включённых моках на `GET /me` отвечает обработчик MSW. Без перехвата Axios обращается
к `VITE_API_BASE_URL` или, если адрес не задан, к тому же сайту.

[Страница профиля](../../src/pages/profile-me/ui/ProfileMePage.tsx) передаёт `endpoints.auth.me` в
`useApiQuery`. Один контракт задаёт ключ кеша, метод и путь для Axios и
[правило перехвата MSW](../../src/shared/api/msw/makeHandler.ts). Ответ возвращается через
Axios и `request` в кеш `QueryClient`. Режим темы хранит [ThemeProvider](../../src/app/providers/theme/ThemeProvider.tsx),
состояние меню — [Header](../../src/widgets/header/Header.tsx). [Композиция UI и навигация](ui-components.md)
показывают зависимости страницы и поведение фокуса при раскрытии меню. [Темизация L2](theming.md) показывает
выбор режима и применение палитры до и после запуска React. [Стилизация L2](styling.md)
объясняет, как кнопка получает цвета. [Foundations L2 и L3](foundations.md) показывают общие шкалы
и независимые роли карточки, поля и вторичного действия.

| Блок                        | Ответственность                                                              | Код                                                                                                                                                                      | Проверка                                                                                                                      |
| --------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Запуск                      | Настроить Axios и при включённых моках дождаться MSW перед рендером `App`    | [main.tsx](../../src/main.tsx), [initApi](../../src/shared/api/init.ts), [плагин Vite](../../vite.config.ts)                                                             | Вручную сравнить перехват `GET /me` в dev с `VITE_MSW=on` и без него                                                          |
| Провайдеры                  | Предоставить тему и клиент запросов, перехватить ошибки вне границы маршрута | [App](../../src/app/App.tsx), [QueryProvider](../../src/app/providers/QueryProvider.tsx), [AppErrorBoundary](../../src/app/providers/errorBoundary/AppErrorBoundary.tsx) | [Тема и загрузка профиля](../../src/app.test.tsx)                                                                             |
| TanStack Router и интерфейс | Выбрать маршрут из дерева и показать страницу в `Outlet`                     | [router](../../src/app/router/router.ts), [корень](../../src/routes/__root.tsx), [маршрут](../../src/routes/profile/me.tsx)                                              | [Меню и переход по ссылке Profile](../../src/app.test.tsx)                                                                    |
| Состояние                   | Сформировать ключ, выполнить запрос при необходимости и сохранить результат  | [QueryClient](../../src/app/providers/queryClient.ts), [useApiQuery](../../src/shared/api/reactQuery.ts)                                                                 | [Чтение](../../src/test/msw-query.smoke.test.tsx), [инвалидация после PATCH](../../src/test/msw-mutation.invalidate.test.tsx) |
| Typed Endpoint Registry     | Задать метод, путь, типы параметров и ответа                                 | [Endpoint](../../src/shared/api/endpoint.ts), [реестр](../../src/shared/api/endpoints.ts)                                                                                | [Параметры пути и поиска](../../src/shared/api/__tests__/users.msw.test.ts)                                                   |
| HTTP-клиент                 | Отправить запрос, вернуть данные или привести ошибку к `AppError`            | [request](../../src/shared/api/request.ts), [httpClient](../../src/shared/api/httpClient.ts), [перехватчик](../../src/shared/api/interceptors.ts)                        | [Преобразование HTTP 500](../../src/test/msw-query.error.test.tsx)                                                            |
| MSW                         | Выбрать сценарий и вернуть ответ для совпавшего запроса                      | [startMsw](../../src/shared/api/msw/start.ts), [обработчики](../../src/shared/api/msw/handlers.ts), [сценарии](../../src/shared/api/msw/withScenario.ts)                 | [Вручную в браузере](../../README.md#как-проверить-обработку-ошибок)                                                          |

## Профиль L2

```mermaid
---
config:
  flowchart:
    rankSpacing: 28
    padding: 8
---
flowchart TD
    Cache["TanStack Query<br/>QueryClient · кеш GET /me"] <-->|useApiQuery| Page["ProfileMePage"]
    Page -->|query и queryKey| Guard["PageQueryGuard"]
    Guard -->|pending| Wait["Загрузка…"]
    Guard -->|success| Data["Показать data.name"]
    Guard -->|"error · throw с __queryKey"| Router["TanStack Router · корневой маршрут"]
    Router -->|errorComponent| Boundary["RouteErrorBoundary"]
    Boundary -->|передаёт onRetry| Screen["ErrorScreen"]
    Screen -->|Повторить| Retry["onRetry · точная инвалидация GET /me"]
    Retry -->|после выполнения Promise| Reset["reset() маршрута"]
    Reset -->|повторное монтирование| Page
    Retry -->|при отказе| Log["Записать ошибку и оставить экран"]
```

**L2 · Действует.** Как профиль показывает результат запроса и восстанавливается после ошибки?
Стрелки показывают переходы и вызовы, двусторонняя — запрос и чтение состояния из кеша.
Родитель — [карта L1](#карта-l1).

[ProfileMePage](../../src/pages/profile-me/ui/ProfileMePage.tsx) передаёт результат хука и ключ
`['GET', '/me']` в [PageQueryGuard](../../src/shared/ui/blocks/page-query-guard/PageQueryGuard.tsx).
При первой загрузке виден текст «Загрузка…» с ролью `status`. При успехе `PageQueryGuard` вызывает
`children(query.data)`, и страница выводит имя из кеша.
Для запросов в [QueryClient](../../src/app/providers/queryClient.ts) настроена одна автоматическая повторная попытка (`retry: 1`).

При окончательной ошибке запроса профиля `PageQueryGuard` добавляет к ней `__queryKey` и выбрасывает её.
TanStack Router выбирает `errorComponent` [корневого маршрута](../../src/routes/__root.tsx).
Этот компонент, [RouteErrorBoundary](../../src/app/providers/router/RouteErrorBoundary.tsx), показывает
[ErrorScreen](../../src/shared/ui/blocks/error-screen/ErrorScreen.tsx) с кнопкой **Повторить**.
После [сброса ошибки маршрута](#повтор-после-ошибки-маршрута-l3) страница снова монтируется.
В [App](../../src/app/App.tsx) внешняя [AppErrorBoundary](../../src/app/providers/errorBoundary/AppErrorBoundary.tsx)
защищает вложенное дерево `RouterProvider` от необработанных ошибок рендера.

### Повтор после ошибки маршрута L3

```mermaid
flowchart TD
    Retry["Повторить"] -->|извлечь ключ из ошибки| Key{"Ключ — массив?"}
    Key -->|Нет| Reset["Сбросить ошибку маршрута"]
    Key -->|Да| Invalidate["Инвалидировать только точный ключ"]
    Invalidate -->|Promise выполнен| Reset
    Invalidate -->|Promise отклонён| Log["Записать причину и оставить экран ошибки"]
```

**L3 · Действует.** Когда кнопка «Повторить» затрагивает кеш? Стрелки показывают действия
[`onRetry`](../../src/app/providers/router/RouteErrorBoundary.tsx) и исходы инвалидации.
Родитель — [профиль L2](#профиль-l2).

Для запроса профиля обработчик ждёт `invalidateQueries({ queryKey: key, exact: true })`
и затем вызывает `reset()`. Если ключ отсутствует или имеет неверный формат, обработчик
сразу вызывает `reset()`. Пример без ключа — [ошибка рендера](../../src/routes/debug/crash.tsx).
Передача `queryKey: undefined`
сняла бы фильтр по ключу даже при `exact: true`. [Тесты повтора](../../src/app/providers/router/RouteErrorBoundary.test.tsx)
проверяют, что остальные записи кеша сохраняют своё состояние.

### Границы проверки

- В [проекте Vitest `app`](../../vitest.config.ts) тесты работают в jsdom. [Сервер MSW для Node.js](../../src/shared/api/msw/server.ts) получает те же обработчики API, что и браузер. [setup.ts](../../src/test/setup.ts) запускает сервер с `onUnhandledFrame: 'error'` и сбрасывает обработчики, сценарии и данные после каждого теста. [Тест HTTP 500](../../src/test/msw-query.error.test.tsx) проверяет `AppError`. [Регрессия профиля](../../scripts/ui.browser.test.mjs) задерживает ответ, возвращает две ошибки 500 и проверяет восстановление по кнопке **Повторить**. Доступна также [ручная проверка](../../README.md#как-проверить-обработку-ошибок).
- Проект `storybook` запускает [Playground и Matrix](../../src/shared/ui/button/Button.stories.tsx), [Card/Theme](../../src/shared/ui/card/Card.stories.tsx), [Foundations](foundations.md#витрина-storybook) и [группы состояний UI](ui-components.md#пример-и-проверки) в Chromium через Playwright. Card/Theme, Actions и Colors создают в памяти роутер для ссылок. [Vitest](../../vitest.config.ts) заранее собирает его зависимость. [Превью](../../.storybook/preview.ts) подключает общие стили. Истории не запускают `bootstrap()` приложения и работают без перехвата MSW. Переключение [тем в панели](theming.md#storybook) проверяет отдельный локальный [тест Playwright](../../scripts/theme.browser.test.mjs).
- [useUrlState](../../src/shared/lib/url-state/urlState.ts) использует `useSearchParams` из `react-router-dom`. В текущих маршрутах TanStack Router вызовов этого хука нет.

## Как агент работает с проектом

[Жизненный цикл задачи](agent-workflow.md) показывает, как восстановить контекст, согласовать
требования и передать результат следующему агенту. До правок сверьтесь с
[текущим шагом](../План%20работ.md#текущий-этап-и-следующий-шаг).
Перед коммитом проверьте [критерии готовности](agent-workflow.md#когда-задача-готова).
Правила публикации и слияния действуют отдельно.

## Как изменения попадают в ветки

```mermaid
flowchart TD
    A["feat-fsd-structure · этап 3"] -->|После 3.9 по поручению| P["Один PR в development"]
    P --> C{"CI на PR прошёл?"}
    Other["Другие PR в development или master"] --> C
    C -->|Нет| F["Устранить причину сбоя"]
    F --> C
    C -->|Да| K{"Обратная синхронизация?"}
    K -->|Да| M["Create a merge commit"]
    K -->|Нет| S["Согласованное слияние по правилам ветки"]
    S --> T["CI по push в целевую ветку"]
    M --> T
```

[Порядок архитектурного ревью](change-review.md) объясняет, когда обосновать изменение контракта
или проверки и кто принимает решение. По решению владельца от 31 декабря 2026 года подэтапы 3.x
проходят последовательно в одной ветке без промежуточных PR. Стрелки показывают порядок
будущей интеграции. [Стратегия выпуска](../releases.md) сохраняется. В `master` один коммит содержит
весь выпуск. Обратное слияние сохраняет связь между выпущенной версией и разработкой.

Запуск проверок задаёт [workflow](../../.github/workflows/ci.yml). Чтобы результат
`Quality (lint/format/typecheck/test)` блокировал слияние при ошибке, владелец отдельно
[настраивает защиту обеих веток](../github-rulesets.md). После слияния успешный CI
на итоговом SHA нужен для публикации версии и удаления временной ветки.

## Проверки в CI

[Каталог правил ESLint](../lint/README.md) · [Локальные проверки и CI](../lint/checks.md)

[CI](../../.github/workflows/ci.yml) запускается для PR в `master` и `development`,
при push в эти ветки и вручную через `workflow_dispatch`.
CI проверяет версию Node.js (26.x) и сверяет версию pnpm с [packageManager](../../package.json)
(`12.30.1`). Зависимости устанавливаются с `--frozen-lockfile`. Только на PR Commitlint
проверяет диапазон от базового коммита до вершины ветки PR.

Во всех запусках выполняются тест форматтера, `pnpm run check` (lock-файлы, Prettier, ESLint и тесты границ
[API](../../scripts/api-boundaries.test.mjs), [FSD](../../scripts/fsd-boundaries.test.mjs),
[циклов исполнения](../lint/architecture.md#l3-откуда-возникает-цикл),
[типов и исключений](../lint/type-safety.md#как-воспроизвести), [React Hooks](../lint/react-hooks.md)),
`pnpm run test:app` и `pnpm run build` (Vite и `tsc` с [noEmit](../../tsconfig.json)).
После установки Chromium CI выполняет `pnpm run test:storybook` и `pnpm run build-storybook`.
[Команды для локальной проверки](../../README.md#проверки-и-сборка).

[Принципы диаграмм](principles.md) · [Шаблон решения](../templates/architecture.md)
