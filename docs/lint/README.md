# Как ESLint проверяет импорт Button

```mermaid
---
config:
  flowchart:
    rankSpacing: 24
    nodeSpacing: 24
    padding: 8
---
flowchart TD
    F["Путь проверяемого файла"] --> Q{"Файл входит в проверку?"}
    Q -->|Нет| X["Пропуск"]
    Q -->|Да| C["Подходящие блоки Flat Config по порядку"]
    P["Пресеты и настройки проекта"] --> C
    C --> R["Активные правила и параметры"]
    C --> T["Парсер для файла"]
    S["Исходный код"] --> T
    T --> A["AST · дерево кода"]
    A --> L["Проверки"]
    R --> L
    L --> D["Сообщения с ID правила"]
```

**Действует · L2 · [Проверки в CI](../architecture/overview.md#проверки-в-ci).**
Стрелка показывает, что нужно следующему шагу. Ромб обозначает выбор по пути файла.
Сверху выбираем настройки для страницы, снизу разбираем её содержимое.

## Практика 3.0.1

Страница [ProfileMePage.tsx](../../src/pages/profile-me/ui/ProfileMePage.tsx) берёт кнопку через вход модуля.

```tsx
import { Button } from '@/shared/ui/button'
```

Заменим только строку пути в памяти. В каждой строке таблицы проверяем **одну и ту же страницу**.

| Откуда берём Button                | Куда привёл TypeScript в `src/shared/ui/button/`    | Диагностики TS | `no-restricted-imports` | Остальной ESLint                                                     |
| ---------------------------------- | --------------------------------------------------- | -------------- | ----------------------- | -------------------------------------------------------------------- |
| `@/shared/ui/button`               | [index.ts](../../src/shared/ui/button/index.ts)     | Нет            | Пропускает              | Чисто                                                                |
| `@/shared/ui/button/Button`        | [Button.tsx](../../src/shared/ui/button/Button.tsx) | Нет            | Ошибка                  | Чисто                                                                |
| `../../../shared/ui/button/Button` | [Button.tsx](../../src/shared/ui/button/Button.tsx) | Нет            | Пропускает              | `simple-import-sort/imports` на старом месте, после сортировки чисто |

Два последних пути открывают одну реализацию в обход публичного входа. На диске остался первый.
Перенос относительного импорта в группу относительных меняет порядок строк. Зависимость от
внутреннего файла при этом сохраняется.

При втором пути правило дописывает к ошибке «UI компоненты должны импортироваться через shared/ui/index.ts».
Эта подсказка устарела. [Руководство UI](../../src/shared/ui/readme.md#публичный-api) рекомендует
вход конкретного модуля `@/shared/ui/button`. Общий индекс сохранён для совместимости.
Исправление сообщения запланировано в [3.2](../План%20работ.md#этап-3).

## Почему ответы различаются

1. **Путь проверяемого файла** — `src/pages/profile-me/ui/ProfileMePage.tsx`.
   ESLint учитывает глобальные исключения и объединяет подходящие объекты массива
   [Flat Config](../../eslint.config.js) по порядку. Поздний блок может изменить уровень правила.
   У истории кнопки и самой кнопки разные настройки.
2. **Исходный код** парсер `typescript-eslint/parser` разбирает в AST, абстрактное синтаксическое дерево.
   У строки выше тип узла `ImportDeclaration`, а `node.source.value` равен `@/shared/ui/button`.
   Это значение внутри файла. Меняя его, мы сохраняем конфигурацию страницы.
3. **Правило** `no-restricted-imports` из ядра ESLint сопоставляет значение с шаблонами.
   У `@/shared/ui/*/*` после имени модуля ожидается ещё один сегмент. Относительная запись
   под этот шаблон не попадает. Правило не вычисляет, в каком слое лежит найденный файл.
4. **TypeScript** разрешает пути по [tsconfig.json](../../tsconfig.json) (`paths`, `moduleResolution: bundler`),
   проверяет существование экспорта и использование его типа. Во всех трёх случаях это одна кнопка.
   Разрешение пути не устанавливает, положено ли странице зависеть от этого файла.

**Плагин** поставляет реализации правил. Подключение `simple-import-sort` даёт имена
`simple-import-sort/imports` и `simple-import-sort/exports`. Их включает отдельный блок `rules`.
**Пресет** задаёт готовый набор настроек. Например, проект берёт `reactHooks.configs.recommended.rules`,
а Storybook меняет часть результата для историй. Сам факт установки пакета ничего не включает.

**Где нужны типы.** В конфигурации страницы `parserOptions.project: true`. Парсер может
передать правилам программу TypeScript и сведения о типах из проекта. Например,
`@typescript-eslint/no-for-in-array` отличает массив от объекта,
`@typescript-eslint/no-unnecessary-condition` сопоставляет условие с возможными значениями,
`@typescript-eslint/no-unnecessary-type-assertion` проверяет эффект приведения,
`@typescript-eslint/require-await` учитывает возвращаемые значения. У включённого
`@typescript-eslint/naming-convention` тоже есть поддержка типов, здесь настроены имена параметров типа.
У этих проверок и `tsc` общий источник сведений — компилятор TypeScript и проект.
`tsc` выдаёт собственные диагностики. ESLint выбирает дополнительные проверки и их строгость.
Сортировке и рассмотренному запрету пути достаточно синтаксиса.

## Как увидеть настройки файла

Снимок от 27 декабря 2026 года, [база abb4861](https://github.com/Vital99878/fe-template-project/commit/abb48610d1511540684b26356fbfb3156cb66ece).
Node.js 26.15.1, pnpm 12.30.1, ESLint 10.17.0, TypeScript 6.0.3. Первые две команды
завершились с кодом 0. Третья выводит настройки без запуска правил.

```powershell
pnpm run lint
pnpm exec tsc --noEmit
pnpm exec eslint --print-config src/pages/profile-me/ui/ProfileMePage.tsx
```

Если имена ключей не конфликтуют, из полного вывода можно выбрать одно правило.

```powershell
$config = pnpm exec eslint --print-config src/pages/profile-me/ui/ProfileMePage.tsx | ConvertFrom-Json
$config.rules.'no-restricted-imports' | ConvertTo-Json -Depth 10
```

**На этой базе используйте следующий вариант.** В PowerShell 7.4.19 обычный `ConvertFrom-Json`
остановился на ключах `ai` и `AI`. Хеш-таблица сохраняет оба ключа.

```powershell
$config = pnpm exec eslint --print-config src/pages/profile-me/ui/ProfileMePage.tsx | ConvertFrom-Json -AsHashtable
$config.rules.'no-restricted-imports' | ConvertTo-Json -Depth 10
$config.rules.'react-hooks/rules-of-hooks'[0]
$config.languageOptions.parser
```

В массиве правила первый элемент задаёт уровень. `0` — выключено (`off`), `1` — предупреждение
(`warn`), `2` — ошибка (`error`). Далее идут параметры. Например, у `no-restricted-imports`
видны `2` и четыре группы `patterns`. У `@typescript-eslint/require-await` на странице уровень `1`.
Отдельно у процесса ESLint есть коды завершения. `0` означает успешный запуск без ошибок,
`1` — ошибки проверки или превышение лимита предупреждений, `2` — сбой запуска, например ошибка
конфигурации. В [lint](../../package.json) лимита `--max-warnings` нет.

Подставьте в `--print-config` путь из каждой ссылки. «Нет» означает, что ключа правила нет
в итоговом `rules`. При `0` ключ есть. У исключённого файла вся команда печатает `undefined`,
такой результат нельзя передавать как JSON.

| Файл                                                                 | `react-hooks/rules-of-hooks` | `storybook/story-exports` | `no-restricted-imports` | `sort-imports` |
| -------------------------------------------------------------------- | ---------------------------- | ------------------------- | ----------------------- | -------------- |
| [ProfileMePage.tsx](../../src/pages/profile-me/ui/ProfileMePage.tsx) | 2                            | Нет                       | 2                       | 0              |
| [Button.tsx](../../src/shared/ui/button/Button.tsx)                  | 2                            | Нет                       | 2                       | 0              |
| [Button.test.tsx](../../src/shared/ui/button/Button.test.tsx)        | 2                            | Нет                       | 2                       | 0              |
| [Button.stories.tsx](../../src/shared/ui/button/Button.stories.tsx)  | 0                            | 2                         | 2                       | 0              |
| [ThemeSwitch.tsx](../../src/features/theme-switch/ThemeSwitch.tsx)   | 2                            | Нет                       | 2                       | 0              |
| [request.ts](../../src/shared/api/request.ts)                        | 2                            | Нет                       | 2                       | 0              |
| [routeTree.gen.ts](../../src/routeTree.gen.ts)                       | Весь файл исключён           | —                         | —                       | —              |

## Карта Flat Config

Порядок соответствует массиву в [eslint.config.js](../../eslint.config.js), включая раскрытие
пресетов из [зависимостей проекта](../../package.json). Объекты только с `ignores` действуют
глобально. Их место в списке не означает, что часть правил уже успела проверить файл.

| По порядку                                | Что меняет блок                                                                                                                                                                                                                                             | Что проверить                                                                                                                         |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Исключения проекта                     | Убирает `eslint.config.js`, `prettier.config.*`, `commitlint.config.*`, `scripts/**`, `.husky/**`, `dist/**`, `storybook-static/**`                                                                                                                         | У самого конфига нет итоговой конфигурации ESLint                                                                                     |
| 2. `tanstackConfig`                       | База JS, TS, TSX, отдельный блок Vue. Настраивает парсер, правила языка, типов, импортов, Node и стиля. Глобально исключает `**/.nx/**`, `**/.svelte-kit/**`, `**/build/**`, `**/coverage/**`, `**/dist/**`, `**/snap/**`, `**/vite.config.*.timestamp-*.*` | У страницы видны `project: true` и `@typescript-eslint/consistent-type-imports`                                                       |
| 3. React Hooks и регистрация сортировщика | Рекомендации Hooks проверяют порядок вызовов и зависимости хуков                                                                                                                                                                                            | На странице `rules-of-hooks` — ошибка, `exhaustive-deps` — предупреждение                                                             |
| 4. Router `flat/recommended`              | Имена параметров маршрута и порядок свойств определения маршрута                                                                                                                                                                                            | `@tanstack/router/route-param-names` — 2, `create-route-property-order` — 1                                                           |
| 5. Query `flat/recommended`               | Зависимости ключа, стабильность клиента и зависимостей, возврат данных, деструктуризация и порядок опций                                                                                                                                                    | `@tanstack/query/exhaustive-deps` — 2, `no-rest-destructuring` — 1                                                                    |
| 6. Дополнительные исключения              | `**/routeTree.gen.ts`, `coverage/**`, `build/**`, `.storybook/**`                                                                                                                                                                                           | И дерево, и [main.ts](../../.storybook/main.ts) исключены                                                                             |
| 7. `eslint-config-prettier/flat`          | Отключает конфликтующие правила оформления. Форматирование выполняет отдельная команда Prettier                                                                                                                                                             | Вопреки комментарию в файле, дальше ещё два блока                                                                                     |
| 8. Правила проекта                        | Ограничивают пути, задают единую сортировку                                                                                                                                                                                                                 | [Разбор ниже](#ограничения-и-сортировка)                                                                                              |
| 9. Storybook `flat/recommended`           | Регистрирует плагин, проверяет экспорты и формат историй `*.story.*` и `*.stories.*`, взаимодействия в `play`. Есть отдельный блок для `.storybook/main.*`                                                                                                  | Глобальное исключение каталога остаётся. Истории в `src` получают `storybook/story-exports` и отключение `react-hooks/rules-of-hooks` |

## Ограничения и сортировка

| Настройка                             | Зачем она нужна                                      | Пример или граница                                                                                                                                                                               |
| ------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `no-restricted-imports` · `**/src/**` | Не связывать импорт с расположением корня исходников | Вместо пути через `src` использовать `@/…`                                                                                                                                                       |
| `@/features/*/*`                      | Не зависеть от устройства фичи                       | `@/features/theme-switch` вместо `@/features/theme-switch/ThemeSwitch`                                                                                                                           |
| `@/shared/ui/*/*`                     | Сохранить возможность менять реализацию компонента   | `@/shared/ui/button` вместо пути к `Button.tsx`                                                                                                                                                  |
| `@/shared/api/*/*`                    | Обращаться к подмодулю через вход                    | `@/shared/api/msw` вместо пути к его файлам. Прямой `@/shared/api/reactQuery` под шаблон не попадает                                                                                             |
| `simple-import-sort/imports` · 2      | Сделать порядок импортов воспроизводимым             | Группы для побочных эффектов без стилей, React и пакетов, затем `app`, `pages`, `entities`, `shared`, `features`, `widgets`, остальных `@/`, родительских и соседних путей, изображений и стилей |
| `simple-import-sort/exports` · 2      | Упорядочить экспорты                                 | Сравнить [вход кнопки](../../src/shared/ui/button/index.ts) с локальными импортами                                                                                                               |
| `sort-imports` и `import/order` · 0   | Избежать конкурирующих требований к сортировке       | Порядок групп не задаёт разрешённые направления между слоями                                                                                                                                     |

## Повторить опыт без записи файлов

Запустите из корня в PowerShell. Сначала скрипт выводит `ImportDeclaration @/shared/ui/button`
из дерева исходной страницы. Затем он передаёт `lintText` реальный `filePath`. Для TypeScript он
подменяет чтение одной страницы в памяти, проверяет, что компилятор увидел подстановку,
и собирает диагностики всего проекта. Повторный запуск ESLint получает только исправление
сортировки. После пути выводятся коды TS, ID правил до и после сортировки. `[]` означает,
что сообщений в этой колонке нет.

<details>
<summary>Показать команду для трёх импортов</summary>

```powershell
@'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ESLint } from 'eslint'
import ts from 'typescript'

const filePath = resolve('src/pages/profile-me/ui/ProfileMePage.tsx')
const original = readFileSync(filePath, 'utf8')
const entry = '@/shared/ui/button'
const eslint = new ESLint()
const { languageOptions } = await eslint.calculateConfigForFile(filePath)
const { ast } = languageOptions.parser.parseForESLint(original, {
  ...languageOptions.parserOptions,
  filePath,
})
const button = ast.body.find((node) => node.source?.value === entry)
console.log(button.type, button.source.value)

const sort = new ESLint({ fix: (m) => m.ruleId === 'simple-import-sort/imports' })
const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile)
if (config.error) throw config.error
const project = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd())
if (project.errors.length) throw project.errors

function checkTypes(text) {
  const host = ts.createCompilerHost(project.options)
  const read = host.readFile
  host.readFile = (name) => (resolve(name) === filePath ? text : read(name))
  const program = ts.createProgram(project.fileNames, project.options, host)
  if (program.getSourceFile(filePath)?.text !== text) throw Error('Wrong source')
  return ts.getPreEmitDiagnostics(program).map((d) => d.code)
}

for (const path of [entry, entry + '/Button', '../../../shared/ui/button/Button']) {
  const text = original.replace("'" + entry + "'", "'" + path + "'")
  if (!text.includes("'" + path + "'")) throw Error('Import not found')
  const [before] = await eslint.lintText(text, { filePath })
  const [sorted] = await sort.lintText(text, { filePath })
  const [after] = await eslint.lintText(sorted.output ?? text, { filePath })
  const ids = (result) => result.messages.map((m) => m.ruleId)
  console.log(path, checkTypes(text), ids(before), ids(after))
}
'@ | node --input-type=module
```

</details>

## Куда дальше

- [Направление зависимости и публичный вход](architecture.md) — две независимые проверки, примеры и пробелы.
- [Пять вопросов и три карточки](principles.md) · [Шаблон карточки](rule-template.md).
- [Исключения и проверка данных](exceptions.md) — проект политики для согласования.
- [Хуки, CI и защита проверок](checks.md) — что есть сейчас и как проверить будущие ограничения.
- [Единый план этапа 3](../План%20работ.md#этап-3) — критерии готовности и бэклог.
