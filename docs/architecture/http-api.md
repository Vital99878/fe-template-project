# HTTP-запросы и границы shared/api

```mermaid
flowchart TD
    UI["Страница или хук приложения"] -.->|выбирает операцию| Registry["endpoints"]
    UI -->|чтение| Q["useApiQuery"]
    UI -->|изменение| M["useApiMutation"]
    Q --> Query["TanStack Query"]
    M --> Query
    Query -->|"queryFn или mutationFn"| R["request"]
    R -.->|проверяет регистрацию| Registry
    R --> Client["httpClient · Axios"]
    Boot["Запуск приложения или тестов"] --> Init["initApi"]
    Init --> Attach["attachInterceptors"]
    Attach -.->|настраивает один раз| Client
    Client -->|без перехвата| Server["Сервер"]
    Client -->|при перехвате| MSW["MSW"]
    MSW -.->|те же операции| Registry
```

**L2 · Действует в этой ветке** · [Карта L1](overview.md#карта-l1). Сплошная стрелка показывает вызов,
пунктир — зависимость от контракта или настройку. На схеме показан путь запроса при обращении к сети.
Если данные в кеше актуальны, TanStack Query может вернуть их без HTTP-запроса.

## Откуда профиль получает тип данных?

```mermaid
---
config:
  flowchart:
    rankSpacing: 26
    padding: 8
    wrappingWidth: 340
---
flowchart TD
    DTO["GetCurrentUserResponseBody"] -.->|TResponseBody в defineEndpoint| Me["endpoints.auth.me"]
    Me -.->|тип операции задаёт T| Hook["useApiQuery(endpoints.auth.me)"]
    Hook -.->|извлечение поля response| Result["InferResponseBody&lt;T&gt;"]
    Result -.->|тип данных useQuery| Profile["ProfileMePage · q.data<br/>тело ответа или undefined"]
    Profile -.->|PageQueryGuard при success| Data["data.name · string"]
```

**L3 · Действует.** Пунктир показывает, как TypeScript выводит тип из объявления
операции. Здесь нет вызовов сети. Путь запроса во время выполнения показан
[на схеме L2](#http-запросы-и-границы-sharedapi).

В [реестре](../../src/shared/api/endpoints.ts) второй параметр `Endpoint` задаёт тело
успешного ответа. [Хук](../../src/shared/api/reactQuery.ts) выводит `T` из аргумента и
передаёт [`InferResponseBody<T>`](../../src/shared/api/endpoint.ts) в `useQuery`.
В [ProfileMePage](../../src/pages/profile-me/ui/ProfileMePage.tsx) у `q.data` тип
`{ id: string; name: string } | undefined`. [PageQueryGuard](../../src/shared/ui/blocks/page-query-guard/PageQueryGuard.tsx)
вызывает `children(query.data)` только при успехе. Внутри функции отображения
`data.name` уже имеет тип `string` без ручной аннотации.

## Имена и владельцы типов HTTP

1. Транспортные типы принадлежат контракту операции. Для четырёх операций они определены
   рядом с [реестром](../../src/shared/api/endpoints.ts) в `shared/api`. Не копируйте их в страницы.
2. Прикладной моделью владеет слайс, которому она нужна. Если появится модель пользователя,
   преобразование DTO в неё разместите рядом с моделью, например в `entities/user/api`.
   Преобразование для формы одной страницы оставьте в слайсе страницы.
   При [выделении формы в фичу](pages-first.md#как-принимать-решение) перенесите его вместе с ней.
3. Если структура подходит потребителю, используйте данные хука напрямую, как в профиле.
   Для этого отдельная модель или функция преобразования не нужна.

Имя объединяет операцию и часть HTTP-контракта. У `Endpoint` и закрытой фабрики
`defineEndpoint` одинаковый порядок параметров. Для отсутствующей части используем
`void`. У `TQueryParams` и `TPathParams` это значение по умолчанию.

| Операция         | Тело запроса                   | Тело успешного ответа        | Строка запроса           | Путь                    |
| ---------------- | ------------------------------ | ---------------------------- | ------------------------ | ----------------------- |
| `GET /me`        | `void`                         | `GetCurrentUserResponseBody` | `void`                   | `void`                  |
| `PATCH /me`      | `UpdateCurrentUserRequestBody` | `void` (204)                 | `void`                   | `void`                  |
| `GET /users/:id` | `void`                         | `GetUserByIdResponseBody`    | `void`                   | `GetUserByIdPathParams` |
| `GET /users`     | `void`                         | `SearchUsersResponseBody`    | `SearchUsersQueryParams` | `void`                  |

Полный объект `UserDto` содержит `id`, `name`, `email` и `createdAt`.
Его используют `GetUserByIdResponseBody`, массив `SearchUsersResponseBody.items`
и [фабрика MSW](../../src/shared/api/msw/factories/user.ts). Моки могут вернуть
дополнительные поля профиля. Контракт `GET /me` гарантирует только `id` и `name`.

### Решение и переход

1 января 2027 года владелец проекта согласовал полные имена типов для потребителей
[`@/shared/api`](../../src/shared/api/index.ts). Сокращение `InferReq` можно было
принять за все аргументы запроса. Оно извлекает только тело. Внутренний
[`RequestArgs`](../../src/shared/api/request.ts) объединяет `body`, `query`, `path` и `config`.

| Часть контракта | Параметр типа   | Прежний импорт | Новый импорт        |
| --------------- | --------------- | -------------- | ------------------- |
| Тело запроса    | `TRequestBody`  | `InferReq`     | `InferRequestBody`  |
| Тело ответа     | `TResponseBody` | `InferRes`     | `InferResponseBody` |
| Строка запроса  | `TQueryParams`  | `InferQuery`   | `InferQueryParams`  |
| Параметры пути  | `TPathParams`   | `InferPath`    | `InferPathParams`   |

Немедленное удаление прежних имён сломало бы импорты. В публичном входе они остались
как псевдонимы типов с `@deprecated`. Замените имя в `import type` и местах использования,
сохранив путь и операцию, например `InferRequestBody<typeof endpoints.auth.updateMe>`.
Вызовы хуков менять не нужно. DTO остаются внутри `shared/api`.
[Проверки типов](../../src/shared/api/__tests__/contract.types.ts) сравнивают обе формы
и вывод для четырёх операций. [Тесты значений](../../src/shared/api/__tests__/contract.test.ts)
контролируют экспорты при выполнении.

## Архитектурные требования

1. **Одна операция — один контракт.** В [реестре](../../src/shared/api/endpoints.ts) закрытая функция
   `defineEndpoint<TRequestBody, TResponseBody, TQueryParams, TPathParams>` связывает метод и путь с типами входных данных и результата.
   Отсутствующий параметр обозначаем `void`. Хуки и [обработчики MSW](../../src/shared/api/msw/handlers.ts)
   используют один объект из `endpoints`.
2. **Для прикладного кода есть два способа отправить запрос.** Читаем через `useApiQuery`, изменяем данные
   через `useApiMutation`. Хуки вызываем в компонентах или собственных React-хуках. Из обработчика события
   вызываем `mutate`. Для подготовки данных вне React отдельного публичного клиента пока нет.
3. **Кеш зависит от операции и её параметров.** Для инвалидации вызываем `apiQueryKey` с теми же `path` и
   `query`, что и при чтении. Тайм-аут и сигнал отмены в ключ не входят. Ключ и функции отправки задают
   [обёртки TanStack Query](../../src/shared/api/reactQuery.ts).
4. **Транспорт закрыт.** Только [request](../../src/shared/api/request.ts) отправляет запрос через
   [httpClient](../../src/shared/api/httpClient.ts). Он подставляет и кодирует параметры пути, передаёт
   `query` и `body`, возвращает `undefined` при 204. Из `config` принимает только `timeout` и `signal`.
   Подменить URL или метод через `config` нельзя.
5. **Инициализация отделена от запросов.** [initApi](../../src/shared/api/init.ts) один раз подключает
   [перехватчик](../../src/shared/api/interceptors.ts) к клиенту. Ошибки по-прежнему приводятся к `AppError`.
   Поведение интерфейса при сбое описано на [схеме профиля](overview.md#профиль-l2).

### Что гарантирует defineEndpoint

В [реестре](../../src/shared/api/endpoints.ts) закрытая фабрика создаёт
`endpoints.auth.me` вызовом `defineEndpoint<void, GetCurrentUserResponseBody>('GET', '/me')`.
В JavaScript у результата два собственных поля — `method` и `path`. Фабрика вызывает
`Object.freeze`, поэтому их нельзя изменить. Служебный ключ `[contract]` из
[объявления Endpoint](../../src/shared/api/endpoint.ts) существует только для компилятора.
Типы `InferRequestBody`, `InferResponseBody`, `InferQueryParams` и `InferPathParams`
извлекают из `[contract]` типы полей `body`, `response`, `query` и `path` соответственно.
Включение ключа в объект изменило бы его состав. Необязательный ключ позволил бы передать
обычную пару метода и пути. Поэтому владелец согласовал одно приведение на возврате из фабрики.

[Тест контракта](../../src/shared/api/__tests__/contract.test.ts) проверяет поля, заморозку и отказ
для копии. При вызове `assertRegistered` реестр сверяет ссылку на операцию. Эта проверка
не читает тело ответа сервера. Для недоверенных данных нужна проверка полей при выполнении.

Тип `RequestParameters` в [транспорте](../../src/shared/api/request.ts) и
[хуке](../../src/shared/api/reactQuery.ts) позволяет опустить аргументы у `auth.me`.
Для `users.byId` остаётся обязательным `path`, для `users.search` — `query`, для изменения
профиля — `body`. Хук передаёт полученные параметры без приведения пустого объекта.
[Отрицательные тесты](../../src/shared/api/__tests__/contract.types.ts) проверяет `tsc`.

При ошибке [normalizeError](../../src/shared/api/normalizeError.ts) читает строковое
`message` из тела и первый непустой строковый идентификатор из заголовков. Отмену,
тайм-аут, отсутствие ответа и неверные данные проверяют [тесты](../../src/shared/api/__tests__/normalizeError.test.ts).

## Кто что импортирует

| Точка входа                                                       | Потребитель                                                          | Назначение                                                                                                                           |
| ----------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [`@/shared/api`](../../src/shared/api/index.ts)                   | Прикладной код                                                       | `endpoints`, типы контрактов и ошибок. `normalizeError` нужен существующему [toAppError](../../src/shared/lib/errors/toAppError.ts). |
| [`@/shared/api/reactQuery`](../../src/shared/api/reactQuery.ts)   | React-компоненты и хуки                                              | `useApiQuery`, `useApiMutation` и `apiQueryKey`. Последний только формирует ключ.                                                    |
| [`@/shared/api/init`](../../src/shared/api/init.ts)               | [main.tsx](../../src/main.tsx) и [setup.ts](../../src/test/setup.ts) | `initApi` до первого запроса.                                                                                                        |
| [`@/shared/api/msw`](../../src/shared/api/msw/index.ts)           | `main.tsx`                                                           | Динамический импорт `startMsw` при включённых моках в разработке.                                                                    |
| [`@/shared/api/msw/testing`](../../src/shared/api/msw/testing.ts) | Тесты                                                                | Сервер, временные обработчики и сброс данных.                                                                                        |

Внутренние тесты в `src/shared/api/__tests__` могут напрямую проверять транспорт. Для остальных тестов
действуют публичные точки входа. За пределами модуля правила одинаковы для алиасов и относительных путей.

## Кто может импортировать TanStack Query напрямую?

```mermaid
flowchart TD
    Import["Импорт из пакета Query"] -->|проверить форму| Named{"Именованный импорт?"}
    Named -->|Нет| Deny["Ошибка ESLint"]
    Named -->|Да| Owner{"Файл и пакет разрешены?"}
    Owner -->|Нет| Deny
    Owner -->|Да| Names{"Все имена и виды импорта разрешены?"}
    Names -->|Нет| Deny
    Names -->|Да| Public{"Сразу реэкспортируется?"}
    Public -->|Да| Deny
    Public -->|Нет| Pass["Импорт разрешён"]
```

**L3 · Действует в этой ветке.** Стрелки показывают, как [правило ESLint](../../eslint/query-imports.js)
проверяет одну зависимость из [схемы HTTP-запросов L2](#http-запросы-и-границы-sharedapi).
По умолчанию прямой импорт запрещён. Разрешение действует только для указанного файла,
пакета и исходного имени. Типы и значения проверяются отдельно. Переименование через `as`
не меняет исходное имя. Прямой реэкспорт и выдача импортированного имени через
`export { alias }` или `export default alias` запрещены.

| Потребитель                                                                                                                                                                                                                             | Что ему нужно                                                                           | Зачем                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [reactQuery.ts](../../src/shared/api/reactQuery.ts)                                                                                                                                                                                     | `useQuery`, `useMutation` и типы ключа и опций                                          | Связать операцию реестра, ключ кеша и вызов `request`                            |
| [queryClient.ts](../../src/app/providers/queryClient.ts)                                                                                                                                                                                | `QueryClient`                                                                           | Создать клиент приложения с общими настройками                                   |
| [QueryProvider.tsx](../../src/app/providers/QueryProvider.tsx)                                                                                                                                                                          | `QueryClientProvider`, `ReactQueryDevtools`                                             | Подключить клиент приложения и инструменты разработки                            |
| [RouteErrorBoundary.tsx](../../src/app/providers/router/RouteErrorBoundary.tsx)                                                                                                                                                         | `useQueryClient` и тип `QueryKey`                                                       | [Повторить запрос по точному ключу](overview.md#повтор-после-ошибки-маршрута-l3) |
| [PageQueryGuard.tsx](../../src/shared/ui/blocks/page-query-guard/PageQueryGuard.tsx)                                                                                                                                                    | Только типы `QueryKey` и `UseQueryResult`                                               | Описать входные данные компонента без доступа к клиенту                          |
| [Повтор](../../src/app/providers/router/RouteErrorBoundary.test.tsx), [чтение](../../src/test/msw-query.smoke.test.tsx), [ошибка](../../src/test/msw-query.error.test.tsx) и [мутация](../../src/test/msw-mutation.invalidate.test.tsx) | `QueryClient`, `QueryClientProvider`. Только тест мутации получает ещё `useQueryClient` | Изолировать кеш каждого теста и проверить обновление после сохранения            |

**Решение владельца от 2 января 2027 года.** Открываем доступ по мере появления сценариев.
Разрешение для целой папки позволило бы любому новому файлу самостоятельно выбирать ключ и
способ загрузки. У страницы уже есть типизированные хуки. Обёртка, которая просто вернёт клиент,
сохранит все его возможности. Общий экземпляр `queryClient` импортирует только `QueryProvider.tsx`.

**Как добавить разрешение.** Покажите, почему публичный API не решает задачу, назовите файл,
пакет, имена, риск и альтернативу. [Согласуйте решение с владельцем](change-review.md#как-оставить-понятный-след).
В том же коммите добавьте точное разрешение с причиной, обновите таблицу и проверьте два примера
в [тестах границ](../../scripts/api-boundaries.test.mjs). Нужный импорт проходит у своего
потребителя и отклоняется у соседнего. Тест сверяет список с реальным кодом и требует непустое
обоснование. При удалении импорта уберите разрешение. Смысл обоснования проверяет владелец.

## Пример с профилем

Внутри [ProfileMePage](../../src/pages/profile-me/ui/ProfileMePage.tsx) используйте одну
операцию для чтения и передачи ключа в `PageQueryGuard`.

```ts
const queryKey = apiQueryKey(endpoints.auth.me)
const q = useApiQuery(endpoints.auth.me)
```

В [интеграционном тесте](../../src/test/msw-mutation.invalidate.test.tsx) после ответа 204
на `PATCH /me` тестовый компонент инвалидирует ключ `apiQueryKey(endpoints.auth.me)`.
Активный запрос `GET /me` получает обновлённый профиль. Разрешение теста на `useQueryClient`
не распространяется на страницу.

## Как проверяем границы

```mermaid
flowchart TD
    A["Зависимость прикладного кода"] --> Kind{"Что используется?"}
    Kind -->|реестр или обёртки| Pass["Разрешено"]
    Kind -->|инициализация или MSW| Owner{"Файл разрешён таблицей?"}
    Owner -->|да| Pass
    Owner -->|нет| Stop["Ошибка ESLint"]
    Kind -->|внутренний файл| Stop
    Kind -->|Axios, fetch или прямой импорт Query| Stop
```

**L3 · Действует в этой ветке.** Стрелки показывают решение [правил ESLint](../../eslint/architecture.js)
для исходников в `src`. Внутри модуля импорт `request` разрешён обёрткам, импорт `httpClient` — транспорту
и инициализации, импорт `attachInterceptors` — инициализации. Исключение составляют тесты самого модуля.

| Правило                   | Проблема                                                   | Почему TypeScript пропускает              | Нарушение и исправление                                        | Исключения                                                                                           | Блокирует CI |
| ------------------------- | ---------------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------ |
| `boundaries/dependencies` | Обход общего транспорта и зависимость от внутренних файлов | Путь существует, экспорт типизирован      | Импорт `@/shared/api/request` в странице → хук из `reactQuery` | Доступ по таблице и внутренние тесты. Axios нужен в `httpClient`, `interceptors` и `normalizeError`. | Да           |
| `project/query-imports`   | Обход общего ключа и правил работы с кешем                 | Пакет экспортирует типизированные функции | На странице вместо `useQuery` используйте `useApiQuery`        | [Точные разрешения](#кто-может-импортировать-tanstack-query-напрямую)                                | Да           |
| `no-restricted-globals`   | Запрос обходит клиент и перехватчик                        | `fetch` есть в типах DOM                  | `window.fetch('/me')` → `useApiQuery(endpoints.auth.me)`       | В проверяемых исходниках исключений нет. Правило охватывает и сторонние URL.                         | Да           |

Эти три правила имеют уровень `error` и входят в `pnpm run check`. Дополнительно действуют
[проверки FSD](../lint/architecture.md). ESLint проверяет известные зависимости
и обращения к глобальному `fetch`. Правило `boundaries/dependencies` разрешает связь `index.ts → endpoints.ts`
ради реестра, поэтому пропустит и реэкспорт внутренней функции `assertRegistered` из того же файла.
Динамически вычисленные пути и произвольные сетевые библиотеки требуют отдельного рассмотрения на ревью.

### Кто подключает браузерные моки и тестовый сервер?

```mermaid
flowchart TD
    Main["main.tsx"] -->|динамический импорт| Web["msw/index.ts"]
    Web -->|реэкспорт| Start["msw/start.ts"]
    Start -->|динамический импорт| Vite["virtual:msw"]
    Start --> Handlers["msw/handlers.ts"]
    Tests["test/setup.ts и тесты"] --> Testing["msw/testing.ts"]
    Testing -->|реэкспорт| Server["msw/server.ts"]
    Server --> Handlers
    Server --> Node["msw/node"]
```

**L3 · Входы MSW.** Стрелка идёт от потребителя к разрешённой зависимости. Без подписи она обозначает
статический импорт. Пути `msw/*.ts` указаны относительно `src/shared/api`.

При [запуске MSW](../msw.md) браузер и тестовый сервер используют одни [обработчики](../../src/shared/api/msw/handlers.ts).
Если обработчик импортирует сервер, браузер получит зависимость от Node.js. Поэтому в [правилах ESLint](../../eslint/architecture.js)
после общего разрешения внутри `shared/api` стоит запрет на `msw/testing.ts`, `msw/server.ts` и `msw/node`.
Побеждает последнее совпадение.

- Тесты подключают [тестовый вход](../../src/shared/api/msw/testing.ts), который реэкспортирует сервер.
  Внешним тестам запрещён прямой импорт `server.ts`. Внутренние тесты `shared/api/__tests__` сохраняют доступ к файлам модуля.
- Пакет `msw` и его подпути, включая `msw/http`, доступны только инфраструктуре `shared/api/msw` и тестам.
  Проверка `module.source` охватывает пакет целиком. Следующий запрет по полному `dependency.source`
  оставляет `msw/node` только [server.ts](../../src/shared/api/msw/server.ts).
- Виртуальный вход `virtual:msw` использует [start.ts](../../src/shared/api/msw/start.ts).
  Обычные модули API, включая `reactQuery.ts`, не могут загрузить браузерные моки или сервер.

### Что проверяется помимо импортов

- **Публичные значения.** В `pnpm run test:app` [два теста](../../src/shared/api/__tests__/contract.test.ts)
  сравнивают отсортированные имена из `Object.keys` с явными списками для `@/shared/api` и `@/shared/api/reactQuery`.
  Добавление, удаление или переименование значения нарушит проверку. Экспорты `export type` исчезают при компиляции.
- **TypeScript.** При `pnpm run build` компилятор `tsc` проверяет [примеры использования](../../src/shared/api/__tests__/contract.types.ts).
  [Закрытый ключ типа](../../src/shared/api/endpoint.ts) исключает обычный объект `{ method, path }`.
  Для `users.byId` нужен `id`, а для `body.name` — строка. Примеры не охватывают полный список экспортируемых типов.
- **Во время выполнения.** Копия `{ ...endpoints.auth.me }` сохраняет тип. Реестр сверяет ссылку на
  исходный объект до обращения к кешу или отправки. [Тесты контракта](../../src/shared/api/__tests__/contract.test.ts)
  проверяют отказ для копии, допустимые поля `config` и повторную инициализацию. DTO описывают ожидаемые типы.
  Содержимое ответа сервера в рантайме по схеме не валидируется.
- **Регрессии правил.** `pnpm run test:boundaries` запускает [разрешённые и запрещённые примеры](../../scripts/api-boundaries.test.mjs)
  на реальном конфиге проекта. В `pnpm run test:app` входят проверки [параметров и поиска](../../src/shared/api/__tests__/users.msw.test.ts)
  и [ошибки 500](../../src/test/msw-query.error.test.tsx).

[Как добавить операцию](../../README.md#работа-с-api-и-msw) · [Сценарии MSW](../msw.md) · [Проверки в CI](overview.md#проверки-в-ci)
