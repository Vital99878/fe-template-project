# Структура FSD и разрешённые зависимости

## L1. Кто за что отвечает и от кого может зависеть?

```mermaid
flowchart TD
    A["app · сборка приложения"] --> P["pages · страницы"]
    P --> W["widgets · крупные блоки"]
    W --> F["features · действия пользователя"]
    F --> E["entities · предметные сущности"]
    E --> S["shared · общие инструменты"]
    P -.-> S
    F -.-> S
    A -.-> F
```

**L1 · Действует в этой ветке.** Карта направлений показывает разрешения, включая слои без реализации.
Стрелка идёт от потребителя к поставщику. Сплошные связи соединяют соседние слои,
пунктир показывает примеры пропуска слоёв. Родительской схемы нет.
[Запуск приложения](../architecture/overview.md#карта-l1) описан отдельно.

| Из ↓ / в → | app    | pages  | widgets | features | entities | shared |
| ---------- | ------ | ------ | ------- | -------- | -------- | ------ |
| app        | Внутри | Да     | Да      | Да       | Да       | Да     |
| pages      | Нет    | Внутри | Да      | Да       | Да       | Да     |
| widgets    | Нет    | Нет    | Внутри  | Да       | Да       | Да     |
| features   | Нет    | Нет    | Нет     | Внутри   | Да       | Да     |
| entities   | Нет    | Нет    | Нет     | Нет      | Внутри   | Да     |
| shared     | Нет    | Нет    | Нет     | Нет      | Нет      | Внутри |

«Да» сохраняет ограничения публичных входов. На диагонали у pages, widgets, features и entities
разрешены только связи в своём слайсе. Даже через `index.ts` обращаться к соседнему слайсу нельзя.
Собирайте их вместе на слое выше. В app и shared нет слайсов, действуют локальные границы модулей.

## L2. Как связаны модули шаблона?

```mermaid
---
config:
  flowchart:
    rankSpacing: 32
    nodeSpacing: 22
    padding: 8
    curve: linear
---
flowchart TD
    Boot["main.tsx"] --> App["App · провайдеры"]
    App --> Provider["ThemeProvider"]
    App --> Router["app/router<br/>routeTree.gen.ts"]
    Router --> Root["routes/__root.tsx"]
    Router --> Route["routes/profile/me.tsx"]
    Root --> Header["widgets/header"]
    Header --> Switch["features/theme-switch"]
    Switch --> Theme["shared/lib/theme"]
    Provider --> Theme
    Route --> Profile["pages/profile-me"]
    Profile --> UI["shared/ui"]
    Profile --> Query["shared/api/reactQuery"]
    Profile --> Registry["Реестр endpoints"]
    Boot -.->|DEV и MSW включён| Mock["shared/api/msw"]
    Mock --> Registry
    Query --> Request["request"]
    Request --> HTTP["httpClient"]
    Boot --> Init["shared/api/init"]
    Init --> HTTP
```

**L2 · Действует.** Карта уточняет [направления L1](#l1-кто-за-что-отвечает-и-от-кого-может-зависеть)
на примере импортов шаблона. Стрелка ведёт к используемому модулю,
пунктир обозначает условный импорт. Реэкспорты объединены, показана выборка связей.
Корень подключает [публичный вход виджета](../../src/widgets/header/index.ts).
[Header](../../src/widgets/header/Header.tsx) берёт переключатель прямо из [входа фичи](../../src/features/theme-switch/index.ts).

- [Запуск](../../src/main.tsx) подключает [App](../../src/app/App.tsx) и [initApi](../../src/shared/api/init.ts).
  [Роутер](../../src/app/router/router.ts) использует [дерево маршрутов](../../src/routeTree.gen.ts).
  [Корень](../../src/routes/__root.tsx) выводит шапку, [маршрут профиля](../../src/routes/profile/me.tsx)
  выбирает [страницу](../../src/pages/profile-me/ui/ProfileMePage.tsx).
- [ThemeProvider](../../src/app/providers/theme/ThemeProvider.tsx) хранит режим темы.
  [Переключатель](../../src/features/theme-switch/ThemeSwitch.tsx) использует
  [контекст](../../src/shared/lib/theme/index.ts). Состояние меню остаётся у Header.
- Страница выбирает [операцию](../../src/shared/api/endpoints.ts) и
  [хук](../../src/shared/api/reactQuery.ts). Кешем владеет QueryClient.
  [request](../../src/shared/api/request.ts) вызывает [клиент](../../src/shared/api/httpClient.ts).
  [Обработчики](../../src/shared/api/msw/handlers.ts) используют тот же реестр.
  Подробнее о [HTTP](../architecture/http-api.md) и [запуске MSW](../msw.md).
- В `pages/profile-me/ui` слой — pages, слайс — profile-me, сегмент — ui.
  В [shared/ui/button](../../src/shared/ui/button/index.ts) сразу после слоя идёт сегмент ui,
  а button — модуль внутри него.

## L3. Какая проверка ловит нарушение?

```mermaid
---
config:
  flowchart:
    rankSpacing: 24
    padding: 6
---
flowchart TD
    File["ESLint проверяет файл"] --> Known{"Файл известен?"}
    Known -->|Нет| Unknown["no-unknown-files"]
    Known -->|Да| Path{"Путь допустим?"}
    Path -->|Нет| Check["Flat Config<br/>no-restricted-syntax"]
    Path -->|Да| Imports{"Есть локальный импорт?"}
    Imports -->|Нет| Done["Локальных нарушений нет"]
    Imports -->|Да| Target{"Цель известна?"}
    Target -->|Нет| Missing["no-unknown-dependencies"]
    Target -->|Да| Policy{"Связь разрешена?"}
    Policy -->|Нет| Block["dependencies или<br/>no-restricted-imports"]
    Policy -->|Да| Done
    classDef failure fill:#fee2e2,color:#991b1b,stroke:#fca5a5
    class Unknown,Check,Missing,Block failure
    style Done fill:#dcfce7,color:#14532d,stroke:#86efac
```

**L3 · Проверка одной связи.** Схема разбирает одну локальную связь из [карты L2](#l2-как-связаны-модули-шаблона).
Стрелки показывают ход диагностики, красным выделены ошибки. Имена правил boundaries сокращены.
Правила ESLint независимы и могут сообщить несколько ошибок. Расположение проверяется даже без импортов.

## L3. Как выбрать точку входа?

```mermaid
---
config:
  flowchart:
    rankSpacing: 30
    padding: 6
---
flowchart TD
    Start["Известны потребитель и цель"] --> Layer{"Матрица 3.1<br/>разрешает связь?"}
    Layer -->|Нет| Deny["Ошибка направления"]
    Layer -->|Да| Same{"Один модуль?"}
    Same -->|Да| Self{"Возврат к своему<br/>индексу?"}
    Same -->|Нет| Entry{"Вход доступен<br/>потребителю?"}
    Self -->|Да| Back["Импорт своего индекса"]
    Self -->|Нет| Good["Связь допустима"]
    Entry -->|Да| Good
    Entry -->|Нет| Wrong["Внутренний файл"]
    style Good fill:#dcfce7,color:#14532d
    style Back fill:#fee2e2,color:#991b1b
    style Wrong fill:#fee2e2,color:#991b1b
    style Deny fill:#fee2e2,color:#991b1b
```

**L3 · Действует в этой ветке.** Стрелки показывают выбор пути для одной зависимости
на [карте модулей](#l2-как-связаны-модули-шаблона). Сначала проверьте направление по
[матрице](#l1-кто-за-что-отвечает-и-от-кого-может-зависеть). Затем сравните владельцев
после разрешения пути. В shared важен конкретный модуль. Для транспорта и MSW действуют
[дополнительные ограничения](../architecture/http-api.md#кто-что-импортирует).

| Владелец                                                                                     | Внешний вход и потребители                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Слайс pages, widgets, features или entities                                                  | Корневой `index.ts` слайса. Индекс внутри сегмента остаётся внутренним.                                                                                                                                      |
| Модуль `shared/ui/*` или `shared/lib/*`                                                      | `index.ts` каталога модуля. [blocks](../../src/shared/ui/blocks/index.ts) объединяет вложенные блоки. Для `toAppError` есть [именованный вход errors](../../src/shared/lib/errors/index.ts).                 |
| [Общий вход UI](../../src/shared/ui/index.ts)                                                | Сохраняет совместимость с `@/shared/ui`. Для нового кода используйте вход компонента. Из реализации UI не возвращайтесь в общий индекс.                                                                      |
| [cx](../../src/shared/lib/cx.ts), [reportWebVitals](../../src/shared/lib/reportWebVitals.ts) | Самостоятельные файлы в lib доступны напрямую.                                                                                                                                                               |
| [controlStyles](../../src/shared/ui/controlStyles.ts)                                        | Только [inputClasses](../../src/shared/ui/input/inputClasses.ts) и [textareaClasses](../../src/shared/ui/textarea/textareaClasses.ts). Страница использует компоненты.                                       |
| [shared/api](../../src/shared/api/index.ts)                                                  | Реестр и типы отдельно от [reactQuery](../../src/shared/api/reactQuery.ts). Инициализация из main и test/setup, браузерный msw из main, msw/testing для тестов. Внутренние тесты API проверяют сам контракт. |
| app и маршруты                                                                               | Файловая сборка и провайдеры сохраняют свои пути. Общий индекс приложения не требуется.                                                                                                                      |

### Пример с Button

```tsx
// src/pages/profile-me/ui/ProfileMePage.tsx
import { Button } from '@/shared/ui/button'

// src/shared/ui/button/Button.tsx
import { buttonClasses } from './buttonClasses'
```

Для страницы оба пути к реализации, `@/shared/ui/button/Button` и
`../../../shared/ui/button/Button`, разрешаются в один файл. При каждом из них
`boundaries/dependencies` указывает исходный путь и рекомендует `@/shared/ui/button`.
У кнопки доступен [Spinner](../../src/shared/ui/spinner/index.ts) через вход модуля.
Внутри одного владельца используйте относительные пути. Проверка также распознаёт
локальный алиас к соседнему файлу. Возврат в свой корневой индекс, в том числе
импорт типа, нарушает правило входа даже без цикла исполнения.

## L3. Откуда возникает цикл?

```mermaid
flowchart TD
    Page["ProfileMePage"] -->|импортирует| Index["button/index.ts"]
    Index -->|реэкспортирует| Button["Button.tsx"]
    Index -->|реэкспортирует| Classes["buttonClasses.ts"]
    Button -->|правильно| Classes
    Button -.->|ошибочный возврат| Index
    style Index fill:#dbeafe,color:#1e3a8a
```

**L3 · Пример для [профиля](#l2-как-связаны-модули-шаблона).** Сплошные стрелки соответствуют
импортам [страницы](../../src/pages/profile-me/ui/ProfileMePage.tsx), реэкспортам
[индекса](../../src/shared/ui/button/index.ts) и прямой зависимости [кнопки](../../src/shared/ui/button/Button.tsx)
от [классов](../../src/shared/ui/button/buttonClasses.ts). Пунктир показывает только учебную ошибку.
Возврат через индекс заставил бы модули загружать друг друга до завершения инициализации.

**Как проверить всю цепочку.** Политика `boundaries/dependencies` видит одну связь.
Например, внутри одного слайса допустимы и `a.ts → ./b`, и `b.ts → @/entities/example/a`.
Вместе они замыкают цикл. На этой паре с реальными файлами пробное включение
`import/no-cycle` в конфигурации шаблона не дало сообщений. Поэтому в `test:boundaries`
входит [проверка графа](../../scripts/runtime-cycles.mjs). TypeScript допускает взаимные импорты
типизированных значений. При раннем чтении одного из них приложение может упасть при загрузке.

- Синтаксическое дерево TypeScript даёт статические импорты ES-модулей и реэкспорты.
  Резолвер `eslint-import-resolver-typescript` сопоставляет пути от `./`, `../` и `@/`
  с файлами по корневому `tsconfig.json`. Ошибка разрешения локального пути прерывает проверку.
  В граф входят файлы ts, tsx, js и jsx в `src`, включая сгенерированное дерево маршрутов,
  тесты и истории. Декларации `.d.ts`, ресурсы, пакеты и вызовы CommonJS `require` не входят.
- Связи только через типы, в том числе `export type` и списки из одних `type`, пропускаются.
  Смешанные списки со значениями и импорты ради побочного эффекта учитываются.
  Границы входов ESLint проверяет и для типов.
- Строковый `import()` проходит проверку входа. Момент загрузки зависит от выполнения кода.
  Отложенное ребро не входит в статический граф. Проверяйте на ревью взаимные ожидания
  при загрузке и пути, вычисляемые во время исполнения.
- Возврат в текущую цепочку обхода останавливает `pnpm run check` на первом цикле
  и печатает, например, `src/a.ts → src/b.ts → src/a.ts`. При возврате к индексу используйте
  прямой локальный импорт. Если две реализации требуют друг друга, вынесите общую часть
  в независимый модуль. Повторите `node --test scripts/runtime-cycles.test.mjs`.

## Куда положить файл

> Архитектурные ограничения должны автоматически контролироваться там, где их можно однозначно формализовать. Соблюдение архитектуры не должно зависеть исключительно от памяти, опыта и дисциплины разработчика.

1. Определите потребителя. Выберите слой по ответственности и проверьте строку матрицы.
2. В pages, widgets, features и entities выберите слайс в kebab-case. Имена сегментов зарезервированы.
   Можно начать с `features/theme-switch/ThemeSwitch.tsx`. Для внешних потребителей добавьте
   [публичный вход слайса](../../src/features/theme-switch/index.ts). Индекс всего слоя не нужен.
3. Оставляйте файлы плоскими или добавляйте нужные разделы. Например,
   `pages/profile-me/ui/form/fields/Name.tsx` не требует правки ESLint. Внутри сегмента
   можно группировать код произвольно, хранить рядом типы, хуки, стили, тесты и истории.
   Правила импортов там продолжают действовать.
4. В shared выберите сразу один из четырёх сегментов. Например, [theme](../../src/shared/lib/theme/index.ts)
   — модуль внутри lib. В app оставляйте сборку, провайдеры, роутер и стили приложения.
   Схема слайса к этим слоям не применяется.

| Раздел      | Содержание                                                            | В слайсе | В shared        |
| ----------- | --------------------------------------------------------------------- | -------- | --------------- |
| `ui`        | Отображение                                                           | Да       | Да              |
| `model`     | Состояние и бизнес-правила                                            | Да       | Нет             |
| `api`       | Работа с данными через принятые обёртки, в shared также сам транспорт | Да       | Да              |
| `lib`       | Локальные инструменты                                                 | Да       | Да              |
| `config`    | Настройки                                                             | Да       | Да              |
| `__tests__` | Служебный каталог тестов                                              | Да       | Внутри сегмента |

Сегменты необязательны. Не создавайте пустые папки. Для нового сегмента согласуйте назначение,
обновите соглашение и схему, затем проверку и примеры. Полной матрицы между сегментами нет.

### Служебные пути

- [main.tsx](../../src/main.tsx) и [файловые маршруты](../../src/routes) имеют права app.
  [Плагин TanStack Router](../../vite.config.ts) обновляет `src/routeTree.gen.ts`.
  Только это дерево исключено из линтинга как исходник и известно как цель уровня app.
  Редактировать вручную его нельзя. Одноимённый файл в другом каталоге проверяется.
  [Главная](../../src/routes/index.tsx) использует корневой ресурс [logo.svg](../../src/logo.svg).
- [Тест приложения](../../src/app.test.tsx) и [src/test](../../src/test) могут собирать приложение.
  [src/stories](../../src/stories) содержит также вспомогательные модули витрины.
  Тесты `*.test.*`, `*.spec.*`, `__tests__` и истории `*.stories.*` рядом с кодом сохраняют слой
  и слайс. Суффикс не разрешает произвольный путь вроде `src/something/x.test.ts`.
  В рабочий код нельзя импортировать ни тесты, ни истории.
- Общие моки принадлежат [shared/api/msw](../../src/shared/api/msw). Для тестов есть вход
  [msw/testing](../../src/shared/api/msw/testing.ts), для запуска в DEV — [msw](../../src/shared/api/msw/index.ts).
  Статические данные сами по себе не считаются моками.

## Как читать ошибку ESLint

[Flat Config](../../eslint.config.js) подключает [политики проекта](../../eslint/architecture.js).
Резолвер TypeScript использует [те же алиасы](../../tsconfig.json), что и [Vite](../../vite.config.ts).
`boundaries/elements` сопоставляет путь от корня и захватывает имя слайса.
`boundaries/files` описывает отдельные служебные входы. Известности по одному из двух признаков достаточно.
Разрешение внешнего пакета не распространяется на локальный алиас. У `boundaries/dependencies`
включены `checkAllOrigins` и `checkInternals`. Если политика не нашлась, проверяемая связь запрещена.
Побеждает последнее совпадение. Поэтому общее разрешение для shared не открывает `request`.

Для имён и сегментов Flat Config выбирает ошибочные пути через `files`. Штатное правило
`no-restricted-syntax` сообщает ошибку на корневом узле `Program`, который есть и у пустого файла.
Например, маска сегмента проверяет только первый каталог внутри слайса.

| Проверка                                       | Риск и граница TypeScript                                                                | Нарушение → исправление                                                                                                           | Исключения                                                                                                                                | Блокирует CI |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `boundaries/no-unknown-files`                  | Файл оказывается вне слоёв. Компилятор принимает исходник по маске проекта.              | `src/helpers/x.ts` → `src/shared/lib/x.ts` для общей функции                                                                      | Служебные пути выше                                                                                                                       | Да           |
| `no-restricted-syntax` · имя слайса            | Разнобой в именах усложняет поиск. TypeScript разрешает любой существующий путь.         | `features/BadName/x.ts` → `features/bad-name/x.ts`                                                                                | Только четыре слоя со слайсами                                                                                                            | Да           |
| `no-restricted-syntax` · сегменты              | Дублирование ответственности в helpers и utils. Типы не определяют роль каталога.        | `features/auth/helpers/x.ts` → `features/auth/lib/x.ts`. `shared/mocks/x.ts` → `shared/api/msw/x.ts` для общего обработчика       | Плоские файлы слайса и произвольная глубина внутри сегмента                                                                               | Да           |
| `boundaries/no-unknown-dependencies`           | Импорт обходит классификацию. TypeScript находит существующий файл вне слоёв.            | Страница берёт `@/components/Header` → `@/widgets/header`                                                                         | Известные служебные цели, внешние пакеты                                                                                                  | Да           |
| `boundaries/dependencies` · слои               | Общая кнопка зависит от фичи или фича от соседней. Тип экспортируемого компонента верен. | `Button → theme-switch` → подключить переключатель в Header                                                                       | Внутри слайса, локальные границы app и shared, служебные потребители выше                                                                 | Да           |
| `boundaries/dependencies` · среды              | Тестовый код попадает в браузер. Системы типов у файлов общие.                           | `Button.tsx → Button.stories.tsx` → история импортирует кнопку                                                                    | Тесты и истории могут использовать собственную инфраструктуру                                                                             | Да           |
| `boundaries/dependencies` · транспорт и пакеты | Обход обработки ошибок или загрузка сервера. TypeScript знает типы клиента и MSW.        | Страница импортирует `axios` или `request` → `useApiQuery`. Фича импортирует `msw/http` → перенести обработчик в `shared/api/msw` | [Точки входа HTTP и MSW](../architecture/http-api.md#кто-что-импортирует), внутренние тесты API. Только `server.ts` использует `msw/node` | Да           |
| `boundaries/dependencies` · вход               | Переименование реализации ломает потребителей. Типы доступны и по глубокому пути.        | `@/shared/ui/button/Button` → `@/shared/ui/button`                                                                                | Внутренние файлы одного владельца и [таблица входов](#l3-как-выбрать-точку-входа)                                                         | Да           |
| `no-restricted-imports` · путь                 | Путь привязан к каталогу src. TypeScript всё равно находит файл.                         | `../../../../src/shared/ui/button` → `@/shared/ui/button`                                                                         | Для статического пути с `/src/` исключений нет                                                                                            | Да           |
| `no-restricted-imports` · имя                  | Страница сама строит запрос и ключ, хотя хук типизирован.                                | `useQuery`, `useMutation` из TanStack → `useApiQuery`, `useApiMutation` и `apiQueryKey`                                           | Исходные хуки нужны `reactQuery.ts`. Странице доступен `useQueryClient`                                                                   | Да           |
| `no-restricted-globals`                        | Запрос обходит клиент. Браузерный `fetch` объявлен в DOM.                                | `window.fetch('/me')` → `useApiQuery(endpoints.auth.me)`                                                                          | Нет, включая `globalThis.fetch`                                                                                                           | Да           |

**Направление и вход.** В [Button](../../src/shared/ui/button/Button.tsx) импорт
`@/features/theme-switch` использует публичный вход, но нарушает направление. Выбор фичи
принадлежит [виджету](../../src/widgets/header/Header.tsx). У профиля направление к кнопке допустимо,
однако путь к реализации закрыт. Внутри самой кнопки допустим `./buttonClasses`.
[Spinner](../../src/shared/ui/spinner/index.ts) остаётся отдельным модулем.
В shared сохраняются и [нормализация ошибки](../../src/shared/lib/errors/toAppError.ts),
и [импорт типа AppError](../../src/shared/ui/blocks/page-query-guard/PageQueryGuard.tsx) из публичного API.

**Пределы проверки.** Область правил структуры и зависимостей — `src/**/*.{ts,tsx,js,jsx}` за вычетом
игнорируемой генерации. Для JS подключён [отдельный проект ESLint](../../eslint/tsconfig.json),
для JSX включён разбор разметки. Пустые каталоги, CSS, SVG, JSON и Markdown как исходники
эти правила не обходят. Разрешённый резолвером импорт стилей или SVG остаётся зависимостью.
`virtual:msw` предоставляет Vite для `start.ts`. Пакет React разрешён как внешний.

Матрица охватывает разрешённые резолвером алиасы и относительные пути, включая `import type`,
реэкспорты и строковый `import()`. Вычисляемые пути требуют ревью. В проверяемых исходниках
запреты глубоких импортов `@/features/*/*` и `@/shared/ui/*/*` заменены проверкой владельца
через `boundaries/dependencies`. Вне этой области прежние текстовые маски сохранены.
Файлы `.mts` и `.mjs` не входят в область этих политик.
Допустимая связь `shared/api/index.ts → endpoints.ts` не гарантирует состав экспортов.
Его отдельно проверяют [тесты контракта](../../src/shared/api/__tests__/contract.test.ts).

## Воспроизведение и CI

31 декабря 2026 года до изменения политик на базе `1ff9ce9` ESLint пропускал
`src/features/auth/helpers/x.ts` без импортов и оба импорта из `src/shared/lib/cx.ts` по путям
`@/features/theme-switch` и `../../features/theme-switch`. Теперь первый пример даёт
`no-restricted-syntax`, оба импорта — `boundaries/dependencies`. Перенесите локальную функцию в
`features/auth/lib/x.ts`, а выбор фичи оставьте виджету.

В начале 3.2 на `4aeee2c` из восьми учебных нарушений только глубокий алиас
кнопки вызывал `no-restricted-imports`. Относительный и динамический импорт реализации
кнопки, реэкспорт и импорт типа из реализации темы, обход входов виджета и страницы,
а также возврат шапки к своему индексу проходили. Теперь в каждом случае одна ошибка
`boundaries/dependencies` уровня `error`. Проверки используют реальные цели на диске.

```bash
pnpm exec eslint --print-config src/pages/profile-me/ui/ProfileMePage.tsx
pnpm exec eslint src/features/theme-switch/ThemeSwitch.tsx
pnpm run test:boundaries
pnpm run check
```

[CI](../../.github/workflows/ci.yml) вызывает [check](../../package.json). Ошибки ESLint уровня
`error` и сбои примеров [FSD](../../scripts/fsd-boundaries.test.mjs) или
[API](../../scripts/api-boundaries.test.mjs), а также [циклы исполнения](../../scripts/runtime-cycles.test.mjs)
останавливают проверку Quality.
Обязательность успешной проверки для слияния определяет [защита ветки](../github-rulesets.md).
Исключение обсуждают с владельцем по [порядку ревью](../architecture/change-review.md),
указывают риск, потребителя, проверку и условие снятия.
