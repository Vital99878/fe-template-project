# История шаблона

Для каждой версии указываем тег, дату, вошедшие этапы и ссылки на PR. Кратко описываем новые возможности,
исправления и действия для перехода. В разделе Unreleased накапливаем изменения до [следующего выпуска](docs/releases.md).

## Unreleased

### Перенос шапки

**Несовместимые импорты.** Подключайте `{ Header }` из `@/widgets/header` вместо
импорта по умолчанию из `src/components/Header.tsx`. Общий индекс `@/features` удалён.
Импортируйте `{ ThemeSwitch }` из `@/features/theme-switch`.

### Границы HTTP-запросов

ESLint и тесты проверяют [точки входа shared/api](docs/architecture/http-api.md).
Незарегистрированный объект теперь отклоняется до отправки запроса.

**Несовместимые изменения и переход**

- Замените `api` на `endpoints` из `@/shared/api`. Добавляйте контракты через внутреннюю `defineEndpoint` в реестре.
- Вместо прямого `request` и фабрик опций используйте `useApiQuery` и `useApiMutation` из `@/shared/api/reactQuery`. Формируйте ключи через `apiQueryKey`. Передавайте обязательные параметры пути и поиска. В `config` остались `signal` и `timeout`.
- Подключайте `initApi` из `@/shared/api/init` на старте приложения и в настройках тестов. Для тестовых утилит используйте `@/shared/api/msw/testing`. Команды `window.__msw.api` сохранены.

## v2.0.0

27 декабря 2026 года

Первый выпуск объединяет подэтапы 2.1, 2.2, 2.2.1 и 2.3. Общие стили, темы и компоненты
можно проверить в Storybook до начала работы над новым проектом.

### Что вошло в шаблон

- **2.1 · Стили и окружение.** В основе шаблона — Node.js 26, pnpm 12.30.1 и Vite с MSW 3.
  Для компонентов приняты Tailwind CSS, `cx` и типизированные варианты. Примеры есть в историях Button.
  Для архитектурных решений введены диаграммы и правила Diagram First. [PR #4](https://github.com/Vital99878/fe-template-project/pull/4) и [PR #5](https://github.com/Vital99878/fe-template-project/pull/5).
- **Ветки и проверки.** CI проверяет PR и push в `development` и `master`. Рабочие ветки
  называем без `/`. Правила выпуска описаны в [руководстве](docs/releases.md). [PR #6](https://github.com/Vital99878/fe-template-project/pull/6) и [PR #8](https://github.com/Vital99878/fe-template-project/pull/8).

### 2.2 · Темизация · [PR #7](https://github.com/Vital99878/fe-template-project/pull/7)

Ручной выбор сразу применяется после смены темы ОС. Режим System
следует за ОС, при недоступном хранилище переключатель работает в памяти. Улучшены
контраст ссылок и клавиатурный фокус. В Storybook добавлен выбор Light/Dark.
[Палитра](docs/architecture/theming.md#правила) настраивается через семантические роли CSS.

**Переход на 2.2.** Если проект импортировал `useTheme`, `ThemeMode` или `ResolvedTheme`
из `@/app/providers/theme`, перенесите эти импорты в `@/shared/lib/theme`.
`ThemeProvider` остаётся в `app`. Ключ `theme:mode` и сохранённые режимы совместимы.

### 2.2.1 · Foundations · [PR #9](https://github.com/Vital99878/fe-template-project/pull/9)

[Каталог CSS](src/app/styles/tokens/index.css) управляет палитрой,
типографикой, отступами, размерами, радиусами, тенями, движением и слоями приложения и Storybook.
Карточки, поля и вторичные действия можно перекрашивать отдельно. В [Foundations](docs/architecture/foundations.md)
появились десять историй с действующими значениями и примерами для Light и Dark.

**Переход на 2.2.1.** Сохраните общий импорт [src/app/styles/index.css](src/app/styles/index.css).
Прямой импорт прежнего файла токенов замените на [tokens/index.css](src/app/styles/tokens/index.css).
Перенесите переопределения цветов в `colors.css` и `colors-dark.css`. Если раньше меняли `card`
для полей или вторичных кнопок, настройте также пары `field` и `secondary`. Для ошибок в полях
используйте `danger-text`. Пропсы компонентов и ключ `theme:mode` сохранены.
Удалён неиспользуемый дубль стилей. Если нужен фиксированный цвет панели браузера,
задайте свой `meta name="theme-color"` в `index.html`.

### 2.3 · UI и доступность · [PR #10](https://github.com/Vital99878/fe-template-project/pull/10)

Закрытое меню пропускается при Tab и Shift+Tab. После Escape,
закрытия кнопкой или выбора Home фокус возвращается к кнопке открытия. Профиль и длинные
сообщения об ошибках помещаются на экране от 320 px. Field сохраняет заданный `id` и
внешнее описание. Недоступные ссылки исключены из навигации. В Storybook добавлены
группы Actions, Forms, Layout и Feedback.

**Переход на 2.3.** Прежние экспорты `@/shared/ui` сохранены. Для нового кода используйте
[публичные входы модулей](src/shared/ui/readme.md#публичный-api). Если импортировали InlineError
по внутреннему пути, замените его на `@/shared/ui/inline-error` в нижнем регистре.
При явном `id` поля обеспечьте его уникальность на странице.

## До первого тега · 25 декабря 2026 года

Контрольная точка в `master` — [493ee65](https://github.com/Vital99878/fe-template-project/commit/493ee65bde3f92fa5a5d45ea2ab6115100cbffb4).
Отдельную версию этой точке не присваивали.

- [PR #4](https://github.com/Vital99878/fe-template-project/pull/4) · Node.js 26, pnpm 12.30.1, MSW 3 с Vite, проверки приложения и Storybook в CI, единые правила стилизации компонентов.
- [PR #5](https://github.com/Vital99878/fe-template-project/pull/5) · Карта архитектуры, диаграммы и правила обновления документации вместе с кодом.
