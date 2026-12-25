# Архитектура приложения

Карта показывает, как приложение запускается в браузере и получает данные для `/profile/me`.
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
    Boot["main.tsx · bootstrap<br/>initApi()"] -->|"dev и VITE_MSW=on"| Start["await startMsw()"]
    Boot -->|иначе| App["App · ThemeProvider<br/>QueryProvider<br/>AppErrorBoundary"]
    Start -->|воркер готов| App
    App --> Router["RouterProvider<br/>TanStack Router"]
    Router -->|"Outlet · /profile/me"| Page["Интерфейс · ProfileMePage"]
    Page <-->|useApiQuery| Query["TanStack Query<br/>Состояние · QueryClient"]
    Query <-->|queryFn| Client["request → httpClient<br/>Axios"]
    Client <-->|без перехвата| Server["Сервер API"]
    Client <-->|"перехват GET /me"| Mock["MSW · handlers"]
    Page -.->|api.auth.me| Registry["Typed Endpoint Registry"]
    Mock -.->|api.auth.me| Registry
```

**Легенда.** Сплошная стрелка показывает следующий шаг. Двусторонняя — вызов и возврат данных
или ошибки. Пунктир идёт от потребителя к контракту, который он использует.

`initApi()` подключает [нормализацию ошибок Axios](../../src/shared/api/normalizeError.ts) до рендера.
При включённых моках браузер дожидается запуска MSW. На `GET /me` отвечает обработчик MSW
или внешний сервер по адресу `VITE_API_BASE_URL`. Без базового адреса запрос идёт на тот же сайт.

[Страница профиля](../../src/pages/profile-me/ui/ProfileMePage.tsx) передаёт `api.auth.me` в
`useApiQuery`. Один контракт задаёт ключ кеша, метод и путь для Axios и
[правило перехвата MSW](../../src/shared/api/msw/makeHandler.ts). Ответ возвращается через
Axios и `request` в кеш `QueryClient`. Режим темы хранит [ThemeProvider](../../src/app/providers/theme/ThemeProvider.tsx),
состояние меню — [Header](../../src/components/Header.tsx).

| Блок                        | Ответственность                                                              | Код                                                                                                                                                                      | Проверка                                                                                                                      |
| --------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Запуск                      | Настроить Axios, при необходимости запустить воркер и отрисовать `App`       | [main.tsx](../../src/main.tsx), [initApi](../../src/app/providers/initApi.ts), [startMsw](../../src/shared/api/msw/start.ts)                                             | Вручную сверить регистрацию воркера в dev и его отсутствие в production                                                       |
| Провайдеры                  | Предоставить тему и клиент запросов, перехватить ошибки вне границы маршрута | [App](../../src/app/App.tsx), [QueryProvider](../../src/app/providers/QueryProvider.tsx), [AppErrorBoundary](../../src/app/providers/errorBoundary/AppErrorBoundary.tsx) | [Тема и загрузка профиля](../../src/app.test.tsx)                                                                             |
| TanStack Router и интерфейс | Выбрать маршрут из дерева и показать страницу в `Outlet`                     | [router](../../src/app/router/router.ts), [корень](../../src/routes/__root.tsx), [маршрут](../../src/routes/profile/me.tsx)                                              | [Меню и переход по ссылке Profile](../../src/app.test.tsx)                                                                    |
| Состояние                   | Сформировать ключ, выполнить запрос при необходимости и сохранить результат  | [QueryClient](../../src/app/providers/queryClient.ts), [useApiQuery](../../src/shared/api/reactQuery.ts)                                                                 | [Чтение](../../src/test/msw-query.smoke.test.tsx), [инвалидация после PATCH](../../src/test/msw-mutation.invalidate.test.tsx) |
| Typed Endpoint Registry     | Задать метод, путь, типы параметров и ответа                                 | [Endpoint](../../src/shared/api/endpoint.ts), [реестр](../../src/shared/api/endpoints.ts)                                                                                | [Параметры пути и поиска](../../src/shared/api/__tests__/users.msw.test.ts)                                                   |
| HTTP-клиент                 | Отправить запрос, вернуть данные или привести ошибку к `AppError`            | [request](../../src/shared/api/request.ts), [httpClient](../../src/shared/api/httpClient.ts), [перехватчик](../../src/shared/api/interceptors.ts)                        | [Преобразование HTTP 500](../../src/test/msw-query.error.test.tsx)                                                            |
| MSW                         | Выбрать сценарий и вернуть ответ для совпавшего запроса                      | [воркер](../../src/shared/api/msw/browser.ts), [обработчики](../../src/shared/api/msw/handlers.ts), [сценарии](../../src/shared/api/msw/withScenario.ts)                 | [Вручную в браузере](../../README.md#как-проверить-обработку-ошибок)                                                          |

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
    Guard -->|"error · throw с __queryKey"| Boundary["RouteErrorBoundary"]
    Boundary --> Screen["ErrorScreen"]
    Screen -->|Повторить| Retry["onRetry"]
    Retry -->|"1. invalidateQueries"| Cache
    Retry -->|"2. reset()"| Page
```

[ProfileMePage](../../src/pages/profile-me/ui/ProfileMePage.tsx) передаёт результат хука и ключ
`['GET', '/me']` в [PageQueryGuard](../../src/shared/ui/blocks/page-query-guard/PageQueryGuard.tsx).
При первой загрузке виден индикатор. При успехе страница получает данные из кеша.
Для запросов в приложении настроена одна автоматическая повторная попытка (`retry: 1`).

При окончательной ошибке `PageQueryGuard` добавляет к ней `__queryKey` и выбрасывает её.
[RouteErrorBoundary](../../src/app/providers/router/RouteErrorBoundary.tsx) показывает
[ErrorScreen](../../src/shared/ui/blocks/error-screen/ErrorScreen.tsx). По кнопке **Повторить**
обработчик дожидается `invalidateQueries({ queryKey: key, exact: true })`, затем вызывает `reset()`
у границы маршрута. Страница снова монтируется, и хук повторяет запрос.

### Границы проверки

- Тесты [проекта app](../../vitest.config.ts) используют [сервер MSW для Node.js](../../src/shared/api/msw/server.ts) через [setup](../../src/test/setup.ts). Тест ошибки проверяет `AppError`. Кнопку **Повторить** проверяют [вручную](../../README.md#как-проверить-обработку-ошибок).
- [CI](../../.github/workflows/ci.yml) проверяет lock-файлы, форматирование, ESLint и типы, а на PR ещё и заголовки коммитов. [Тесты и сборки](../../README.md#проверки-и-сборка) запускаются отдельно.
- [useUrlState](../../src/shared/lib/url-state/urlState.ts) использует `useSearchParams` из `react-router-dom`. В текущих маршрутах TanStack Router вызовов этого хука нет.

[Принципы диаграмм](principles.md) · [Шаблон решения](../templates/architecture.md)
