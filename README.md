# fe-template-project

`master` содержит расширенный шаблон React и TypeScript с архитектурой Feature-Sliced Design.
Vite собирает приложение, TanStack Router управляет маршрутами, а TanStack Query и Axios работают
с типизированным API. Можно начать разработку без бэкенда и проверять компоненты в Storybook.

## Запуск из чистого клона

Установите Git и [Node.js 26 LTS с npm](https://nodejs.org/en/download).
Для разработки и CI используйте версию 26.x, указанную в [.nvmrc](.nvmrc).
Совместимые версии, включая Node.js 24 от 24.15.0, перечислены в `engines.node`
в [package.json](package.json). Для установки или обновления pnpm используйте npm.

```bash
npm install --global pnpm@12.30.1
git clone https://github.com/Vital99878/fe-template-project.git
cd fe-template-project
node -v
pnpm -v
pnpm install --frozen-lockfile
pnpm dev
```

В каталоге проекта ожидаются Node.js `v26.x` и pnpm `12.30.1` из `packageManager`.
Если версии отличаются, проверьте порядок каталогов в `PATH`. В Windows выполните
`where.exe node` и `where.exe pnpm`. Corepack не требуется.

Откройте [главную страницу](http://localhost:3000/). В шапке можно открыть меню и переключить тему.
Ссылка **Profile** ведёт на [страницу профиля](http://localhost:3000/profile/me).
В режиме разработки MSW по умолчанию возвращает профиль с именем «Виталий».

## Проверки и сборка

Для браузерных тестов один раз установите Chromium из версии Playwright, закреплённой в проекте.
Повторите команду после обновления Playwright.

```bash
pnpm exec playwright install chromium --only-shell
```

| Команда                                             | Что делает                                                                             |
| --------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `node --test scripts/commitlint-formatter.test.cjs` | Проверяет вывод ошибок и предупреждений Commitlint                                     |
| `pnpm run check`                                    | Проверяет lock-файлы, Prettier, ESLint и запускает тесты границ                        |
| `pnpm run test:boundaries`                          | Проверяет FSD, API, циклы, [типы и исключения](docs/lint/type-safety.md), React Hooks  |
| `node --test scripts/react-hooks.test.mjs`          | Проверяет [уровни и примеры React Hooks](docs/lint/react-hooks.md)                     |
| `pnpm exec tsc -p tsconfig.json --noEmit`           | Проверяет типы                                                                         |
| `pnpm test`                                         | Запускает оба проекта Vitest                                                           |
| `pnpm run test:app`                                 | Проверяет приложение, запросы и мутации в jsdom с сервером MSW                         |
| `pnpm run test:storybook`                           | Запускает истории в Chromium через Playwright                                          |
| `pnpm build`                                        | Собирает приложение в `dist` и проверяет типы                                          |
| `pnpm preview`                                      | Запускает локальный просмотр собранного приложения                                     |
| `pnpm storybook`                                    | Открывает Storybook на порту 6006                                                      |
| `pnpm run build-storybook`                          | Собирает статический Storybook в `storybook-static`                                    |
| `node --test scripts/theme.browser.test.mjs`        | После обеих сборок проверяет в Chromium раннюю тему, контраст, Tab и панель Storybook  |
| `node --test scripts/foundations.browser.test.mjs`  | После обеих сборок проверяет роли, контраст, размеры, состояния и адаптивность витрины |
| `node --test scripts/ui.browser.test.mjs`           | После обеих сборок проверяет меню, ширину профиля и повтор запроса после ошибки        |
| `node --test scripts/ui-stories.browser.test.mjs`   | В собранном Storybook проверяет старые ID, состояния UI и клавиатуру на 320 px         |
| `pnpm audit`                                        | Проверяет зависимости на известные уязвимости                                          |

Для форматирования отдельных файлов используйте `pnpm run format <путь>`.
Команда `pnpm run lint:fix` применяет доступные исправления ESLint.

В Storybook откройте [shared/ui/Button](src/shared/ui/button/Button.stories.tsx).
В `Playground` можно менять параметры кнопки, в `Matrix` — сравнить варианты и состояния.
Переключите Light/Dark в панели и откройте [Card/Theme](src/shared/ui/card/Card.stories.tsx)
для проверки ссылок и полей. Storybook запускается без перехвата запросов MSW.
В [Actions](src/stories/Actions.stories.tsx) проверьте действие и навигацию в памяти,
в [Forms](src/stories/Forms.stories.tsx) — подсказки и ошибки, в [Layout](src/stories/Layout.stories.tsx) —
узкую карточку, в [Feedback](src/stories/Feedback.stories.tsx) — загрузку и локальный повтор.
Четыре команды `node --test scripts/*.browser.test.mjs` из таблицы выполняются локально.
Выбор [темы превью](docs/architecture/theming.md#storybook) не меняет режим приложения.
В [Foundations → Colors](docs/architecture/foundations.md#витрина-storybook) сравните вычисленные цвета и допустимые пары текста и фона.

### Что проверяет CI

[GitHub Actions](.github/workflows/ci.yml) запускается для PR в `master` и `development`,
при push в эти ветки и вручную через `workflow_dispatch`.
На Linux шаг `pnpm/setup` устанавливает Node.js 26 и pnpm из `packageManager`.
После сверки версий CI один раз выполняет `pnpm install --frozen-lockfile`.

Только на PR Commitlint проверяет диапазон от базового коммита до вершины ветки.
При каждом запуске CI проверяет форматтер, выполняет `pnpm run check`, тесты приложения
и `pnpm run build`. Сборка включает `tsc` с [noEmit](tsconfig.json).
Затем CI устанавливает Chromium с системными библиотеками, запускает тесты историй и собирает Storybook.

При обновлении зависимостей проверяйте `pnpm ignored-builds`. Решения по скриптам сборки
задавайте для конкретных пакетов в [pnpm-workspace.yaml](pnpm-workspace.yaml).

## Работа с API и MSW

В компонентах и хуках выбирайте операцию из [реестра](src/shared/api/endpoints.ts).
Используйте `useApiQuery` для чтения и `useApiMutation` для изменений.
[Схема запросов и правила импорта](docs/architecture/http-api.md) объясняют, где проходит граница модуля.

```ts
import { endpoints } from '@/shared/api'
import { useApiMutation, useApiQuery } from '@/shared/api/reactQuery'

export function useProfile() {
  const profile = useApiQuery(endpoints.auth.me)
  const update = useApiMutation(endpoints.auth.updateMe)
  return { profile, update }
}
```

Чтобы добавить запрос, объявите его в `endpoints.ts` через
`defineEndpoint<TRequestBody, TResponseBody, TQueryParams, TPathParams>`.
Следуйте [соглашению об именах и владельцах типов](docs/architecture/http-api.md#имена-и-владельцы-типов-http).
Для отсутствующих данных используйте `void`. Добавьте [сценарий MSW](docs/msw.md#новый-запрос)
и тест по примеру [поиска пользователей](src/shared/api/__tests__/users.msw.test.ts).

При `VITE_MSW=on` в режиме разработки [плагин MSW 3 для Vite](vite.config.ts) предоставляет
`virtual:msw`. Приложение [включает перехват](src/shared/api/msw/start.ts) до первого рендера.
Генерировать файл воркера вручную не нужно. Тесты приложения используют отдельный
[сервер MSW для Node.js](src/shared/api/msw/server.ts).

### Как проверить обработку ошибок

В режиме разработки при `VITE_MSW=on` откройте консоль браузера на странице профиля.
Переключите сценарий для `GET /me` и перезагрузите страницу, чтобы повторить запрос без кеша.

```js
window.__msw.setEndpoint(window.__msw.api.auth.me, window.__msw.scenario.serverError)
location.reload()
```

На экране появится ошибка HTTP 500. Выполните `window.__msw.reset()` и нажмите **Повторить**.
Список сценариев доступен в `window.__msw.scenario`. Подробнее о работе моков читайте в
[инструкции MSW](docs/msw.md).

Для работы с реальным сервером задайте `VITE_MSW=off` и `VITE_API_BASE_URL` в `.env.development.local`,
затем перезапустите Vite. В production MSW не запускается. Укажите адрес API перед сборкой
или настройте сервер для обработки запросов по относительным путям, включая `GET /me`.

## Структура приложения

Начните с [Pages First](docs/architecture/pages-first.md). Логику одной страницы можно оставить в её слайсе.
Сверьте [карту FSD, матрицу и примеры ошибок](docs/lint/architecture.md).
Алиас `@/` указывает на `src/`. Если вы выделили фичу, ей может хватить одного компонента, например
[`theme-switch/ThemeSwitch.tsx`](src/features/theme-switch/ThemeSwitch.tsx). Добавляйте
сегменты по мере необходимости. Перечислять новые имена слайсов в ESLint не нужно.
Из другого модуля используйте [публичный вход](docs/lint/architecture.md#l3-как-выбрать-точку-входа),
например `@/shared/ui/button` или `@/shared/lib/errors`. Внутри модуля обращайтесь
к нужному файлу напрямую, например `./buttonClasses`.
Если `pnpm run check` показывает [цикл исполнения](docs/lint/architecture.md#l3-откуда-возникает-цикл),
пройдите по цепочке импортов и реэкспортов. Отдельно запустить проверку можно через
`node --test scripts/runtime-cycles.test.mjs`.

- [Корневой компонент](src/app/App.tsx) подключает тему, TanStack Query, обработку ошибок и маршрутизатор.
- [Файловые маршруты](src/routes) описывают страницы. Vite обновляет `src/routeTree.gen.ts` автоматически.
- [Корневой маршрут](src/routes/__root.tsx) подключает [шапку](src/widgets/header/index.ts) через `@/widgets/header`. Виджет использует [переключатель темы](src/features/theme-switch/index.ts) через `@/features/theme-switch`.
- [Профиль](src/pages/profile-me/ui/ProfileMePage.tsx) показывает загрузку данных и обработку ошибок.
- [Базовые компоненты](src/shared/ui/readme.md) и [составные блоки](src/shared/ui/blocks/readme.md) используют общие стили Tailwind CSS.
- [Тест навигации](src/app.test.tsx) проверяет главную страницу, меню, тему и переход в профиль.

## Архитектура

[Обзор приложения](docs/architecture/overview.md) показывает путь от запуска до ответа API и повторного запроса профиля.
[Композиция UI](docs/architecture/ui-components.md) показывает зависимости профиля и переходы фокуса в меню.
Используйте публичные входы конкретных модулей, как в [примере поля](src/shared/ui/readme.md#пример-поля).
[Стилизация UI](docs/architecture/styling.md) объясняет, где задаются компоновка, варианты кнопок и цвета темы.
[Темизация](docs/architecture/theming.md) описывает выбор режима до и после запуска React.
[Foundations](docs/architecture/foundations.md) показывает, как настроить палитру, шрифты и размеры
в [каталоге токенов](src/app/styles/tokens/index.css). Компонентам достаточно классов
`bg-card text-card-fg` или `bg-primary text-primary-fg` без вызова `useTheme()`.
Для описания изменений используйте [принципы Diagram First](docs/architecture/principles.md)
и [шаблон архитектурного решения](docs/templates/architecture.md).

## Работа с Git

Для новых проектов используйте `master` или конкретный тег. Подэтапы разработки собираются в `development`.
[Ветки и версии](docs/releases.md) · [История изменений](CHANGELOG.md)

Агенту разрешены локальные коммиты по текущей задаче без повторного согласования.
Создание веток и pull requests требует явного поручения. Согласуйте `push`, `merge` и `rebase`
с пользователем. Полные правила приведены в [AGENTS.md](AGENTS.md).

По умолчанию пишите без ключа задачи. Укажите тип, необязательную область и краткое описание.
Длина заголовка до 100 символов. Если есть реальный ключ задачи, его можно поставить перед
типом через пробел. Не придумывайте номера.

```text
fix(api): исправить обработку ошибки
```

Список областей задан в [конфигурации Commitlint](commitlint.config.cjs). Чтобы сделать ключ
обязательным в производном проекте, поменяйте только `REQUIRE_TICKET` на `true` в этом файле.
[Хук Husky](.husky/commit-msg) и [проверка PR в CI](.github/workflows/ci.yml) читают одну конфигурацию.
Husky также проверяет lock-файлы и запускает lint-staged.
