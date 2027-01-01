# Где останавливается изменение

```mermaid
flowchart TD
    Hook["pre-commit"] --> Lock["Проверка lock-файлов"]
    Lock --> Staged["lint-staged · индекс"]
    Staged --> Fast["Директивы и приведения<br/>в изменённых файлах"]
    Msg["commit-msg"] --> Local["Commitlint"]
    CI["Quality · GitHub Actions"] --> Check["pnpm run check"]
    Check --> Files["check:lockfiles"]
    Files --> Format["format:check · Prettier"]
    Format --> Lint["lint · ESLint"]
    Lint --> Tests["test:boundaries"]
    Tests -.-> Policy["FSD, API и циклы"]
    Tests -.-> Types["Типы и исключения"]
    Tests -.-> React["React Hooks"]
    Tests -->|после успешного check в CI| Build["Тесты и сборки приложения и Storybook"]
    CI -->|Только PR| Range["Commitlint · диапазон PR"]
```

**L2 · Действует.** Где ошибка остановит локальный коммит или задачу Quality?
Сплошные стрелки показывают запуск и порядок обязательных шагов на каждом пути.
Пунктир перечисляет области последовательных тестов внутри `test:boundaries`.
Порядок команд задают [package.json](../../package.json) и
[workflow](../../.github/workflows/ci.yml). См. [обзор CI](../architecture/overview.md#проверки-в-ci).

- [pre-commit](../../.husky/pre-commit) проверяет lock-файлы и запускает команды
  [lint-staged](../../package.json) для подготовленных файлов подходящих расширений.
  До исправлений ESLint и Prettier [проверка исходников](../../scripts/source-policy.mjs)
  разбирает директивы и приведения в подготовленных файлах `src`.
  [commit-msg](../../.husky/commit-msg) проверяет сообщение локального коммита.
- `pnpm run check` проверяет lock-файлы, форматирование, ESLint по проекту и архитектурные тесты.
  Ошибка прерывает выполнение. Предупреждение само по себе не останавливает `eslint .`.
  [Команда test:boundaries](../../package.json) выполняет группы последовательно.
  Так [проверка циклов](architecture.md#l3-откуда-возникает-цикл) читает дерево после
  удаления временных файлов [тестов FSD](../../scripts/fsd-boundaries.test.mjs).
  [Типовые примеры](../../scripts/type-safety.test.mjs) используют настоящий проект TypeScript.
  [Проверка исключений](type-safety.md#l3-как-проверяется-исключение) читает дерево независимо
  от игноров ESLint и хука. Ошибку при копировании можно воспроизвести командой
  `node --test scripts/source-policy.test.mjs`.
  [Тесты React Hooks](../../scripts/react-hooks.test.mjs) сверяют [уровни и диагностику](react-hooks.md).
  Все группы идут с `--test-concurrency=1`. Сбой любой группы возвращает ненулевой код
  из `test:boundaries` и `check`, поэтому шаг Quality завершается ошибкой без второго запуска.
- CI повторяет проверку на PR в постоянные ветки, при push в них и при ручном запуске.
  Сборка приложения включает `tsc`. Обязательность результата для слияния определяет
  [защита веток](../github-rulesets.md).

## Что остаётся на ревью

Сверьте `git diff --cached --name-status -M` с [критическими путями](../architecture/change-review.md#какие-файлы-требуют-внимания).
Учитывайте удаления и обе стороны переименования. Проверьте также скрипты, которые вызывает CI.
Смысл причины оценивает ревьюер. Предупреждения об ослаблении защиты и пример CODEOWNERS
остаются в [плане 3.0](../План%20работ.md#критерии-приёмки-305).
