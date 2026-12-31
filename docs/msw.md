# MSW 3

```mermaid
flowchart TD
    Boot["Браузер · bootstrap()"] --> Gate{"DEV и VITE_MSW=on?"}
    Gate -->|да| Start["startMsw() · network.configure()"]
    Start -.->|import| Vite["virtual:msw · плагин msw()"]
    Start --> Enable["await network.enable()"]
    Gate -->|нет| UI["Рендер App"]
    Enable --> UI
    Tests["Vitest · app"] --> Entry["msw/testing"]
    Entry --> Node["Node.js · setupServer()"]
    Node --> Listen["beforeAll · server.listen()"]
    Listen --> Run["Тест"]
    Run --> Reset["afterEach · сброс"]
    Start -.-> Shared["Общие handlers"]
    Node -.-> Shared
```

Сплошные стрелки показывают порядок запуска, пунктирные ведут к модулю или обработчикам, которые использует блок.
Разрешённые импорты показаны на [схеме входов MSW](architecture/http-api.md#кто-подключает-браузерные-моки-и-тестовый-сервер).

## Браузер

[Плагин Vite](../vite.config.ts) отдаёт скрипт Service Worker в разработке.
При включённых моках [bootstrap](../src/main.tsx) ждёт [startMsw](../src/shared/api/msw/start.ts)
до рендера. Функция загружает `virtual:msw`, настраивает обработчики и включает перехват.
Копировать скрипт в `public` не нужно.

Для неизвестных запросов действует `onUnhandledFrame: 'warn'`. Навигация к страницам приложения
проходит к Vite. Для `POST /__tsd/console-pipe` задан явный пропуск, иначе Devtools пересылает
предупреждение MSW о собственном запросе и цикл повторяется.

По умолчанию в [.env.development](../.env.development) включён `VITE_MSW=on`.
Для отключения задайте `VITE_MSW=off` в `.env.development.local` и перезапустите Vite.
В production и [Storybook](../.storybook/preview.ts) перехват не запускается.

## Сценарии и данные

[Обработчики](../src/shared/api/msw/handlers.ts) используют метод и путь из
[Endpoint Registry](../src/shared/api/endpoints.ts). [Сценарий](../src/shared/api/msw/mockConfig.ts)
для пары «метод и путь» имеет приоритет над общим. По умолчанию действует `happy`.

Перед обновлением профиля `PATCH /me` проверяет строковое поле `name`. Если поле
отсутствует или имеет неверный тип, обработчик возвращает HTTP 400 и сохраняет старое имя.
При загрузке из localStorage проверяются имена сценариев и поля [профиля](../src/shared/api/msw/state.ts).
При ошибке используются начальные настройки и данные. См. [проверки ввода](../src/shared/api/__tests__/input.msw.test.ts).

В приложении реестр называется `endpoints`. Для совместимости в консоли он доступен как `window.__msw.api`.
В консоли браузера на странице `/profile/me` можно задать ошибку только для чтения профиля.

```js
const mocks = window.__msw
mocks.setEndpoint(mocks.api.auth.me, mocks.scenario.serverError)
location.reload()
```

После HTTP 500 выполните `window.__msw.reset()` и нажмите **Повторить**.
[Команды консоли](../src/shared/api/msw/devTools.ts) разделяют сценарии и данные.

- `get()` показывает настройки. `setDefault(scenario)` меняет общий сценарий.
  Вызов `setEndpoint(endpoint)` без второго аргумента снимает исключение для одного запроса.
- `reset()` сбрасывает сценарии. `state.reset()` восстанавливает [профиль](../src/shared/api/msw/state.ts)
  и [список из 40 пользователей](../src/shared/api/msw/db/usersDb.ts) из [фабрики](../src/shared/api/msw/factories/user.ts).
  Настройки и профиль сохраняются в localStorage под ключами `msw:config` и `msw:state:me`.

## Тесты приложения

`pnpm run test:app` запускает [проект Vitest](../vitest.config.ts) в jsdom.
[Сервер MSW](../src/shared/api/msw/server.ts) получает те же обработчики API.
Тесты импортируют сервер, сброс и `makeHandler` через [`@/shared/api/msw/testing`](../src/shared/api/msw/testing.ts).
[Настройка тестов](../src/test/setup.ts) включает `onUnhandledFrame: 'error'`.
После каждого теста сбрасываются временные обработчики, сценарии и данные.
После всех тестов файла сервер закрывается.

## Новый запрос

1. Опишите метод, путь и типы в [реестре операций](architecture/http-api.md). Добавьте в `handlers` правило
   [withScenario](../src/shared/api/msw/withScenario.ts) с обязательным сценарием `happy`.
2. Используйте [готовые ответы](../src/shared/api/msw/responses.ts) и при необходимости
   [разбор параметров](../src/shared/api/msw/lib/query.ts). Пример для `GET /me` взят из обработчиков.

```ts
withScenario(endpoints.auth.me, {
  happy: async () => await jsonOk(getMe()),
  forbidden: () => jsonError(403, 'No access'),
})
```

3. Проверьте [запрос](../src/shared/api/__tests__/users.msw.test.ts) и
   [приоритет сценариев](../src/shared/api/__tests__/scenarios.msw.test.ts).
   Для временной замены ответа в одном тесте используйте [server.use](../src/test/msw-query.error.test.tsx).
