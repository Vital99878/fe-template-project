# Примитивы shared/ui

Перед изменением проверьте [композицию UI](../../../docs/architecture/ui-components.md).
Примитивы работают с обычными атрибутами HTML. Данные страницы и бизнес-правила остаются у вызывающего кода.

## Публичный API

Импортируйте из каталога конкретного модуля. Его `index.ts` задаёт публичный API.
Внутри модуля используйте относительные пути к соседним файлам. Прежние экспорты
[общего индекса](index.ts) сохранены для совместимости.
Проверка [публичного входа](../../../docs/lint/architecture.md#l3-как-выбрать-точку-входа)
запрещает возвращаться через свой индекс и импортировать реализацию другого модуля.
Например, внутри Button используйте `./buttonClasses`, снаружи — `@/shared/ui/button`.

| Импорт                                                                             | Назначение                                                                       |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [@/shared/ui/button](button/index.ts)                                              | Button для действий, LinkAsButton для навигации с теми же вариантами и размерами |
| [@/shared/ui/link](link/index.ts)                                                  | AppLink с обычным, приглушённым, опасным или контрастным оформлением             |
| [@/shared/ui/field](field/index.ts)                                                | Field связывает одну подпись, описание и ошибку с контролом                      |
| [@/shared/ui/input](input/index.ts), [@/shared/ui/textarea](textarea/index.ts)     | Input и Textarea с нативными атрибутами                                          |
| [@/shared/ui/card](card/index.ts)                                                  | Card, CardHeader, CardContent, CardFooter                                        |
| [@/shared/ui/spinner](spinner/index.ts), [@/shared/ui/skeleton](skeleton/index.ts) | Spinner сообщает о загрузке, Skeleton получает размеры от родителя               |
| [@/shared/ui/inline-error](inline-error/index.ts)                                  | InlineError показывает локальную ошибку и принимает обработчик повтора           |
| [@/shared/ui/blocks](blocks/index.ts)                                              | [Состояния страницы и экран ошибки](blocks/readme.md)                            |

## Пример поля

```tsx
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'

;<Field label="Город" required hint="На русском">
  <Input id="city" name="city" uiSize="md" size={18} fullWidth />
</Field>
```

`uiSize` выбирает высоту поля, `size` у Input остаётся нативным. Если передать `error` в Field,
подсказка останется в описании вместе с ошибкой. Для многострочного ввода используйте
Textarea с `rows`. См. [Forms/Field](../../stories/Forms.stories.tsx).

## Стилизация и доступность

Оставляйте компоновку в JSX. Варианты и состояния собирайте из типизированных таблиц
через общий `cx`. Button и LinkAsButton используют [buttonClasses](button/buttonClasses.ts).
`size` выбирает sm/md/lg, `variant` — primary, secondary, ghost или danger. Во время
`isLoading` повторная активация заблокирована, состояние загрузки приоритетнее `disabled`.

Выбирайте пары из [Foundations](../../../docs/architecture/foundations.md).
Карточка использует `bg-card text-card-fg`, поле — `bg-field text-field-fg`,
вторичная кнопка — `bg-secondary text-secondary-fg`.
Сверьте [правила стилизации](../../../docs/architecture/styling.md) и
[проверки клавиатуры и ширины](../../../docs/NFR%20ДЛЯ%20UI,%20UX.md).
