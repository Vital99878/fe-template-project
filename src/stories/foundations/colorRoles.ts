type ColorSample = readonly [utility: string, pair: string | null, purpose: string]

export const colorGroups = [
  {
    title: 'Страница и поверхности',
    samples: [
      ['bg-bg', 'text-fg', 'Страница'],
      ['text-fg', 'bg-bg', 'Основной текст'],
      ['bg-surface', 'text-surface-fg', 'Подложка группы'],
      ['text-surface-fg', 'bg-surface', 'Текст на поверхности'],
      ['bg-surface-raised', 'text-surface-fg', 'Приподнятая панель'],
      ['bg-card', 'text-card-fg', 'Карточка'],
      ['text-card-fg', 'bg-card', 'Текст карточки'],
    ],
  },
  {
    title: 'Действия',
    samples: [
      ['bg-primary', 'text-primary-fg', 'Основное действие'],
      ['text-primary-fg', 'bg-primary', 'Подпись действия'],
      ['bg-primary-hover', 'text-primary-fg', 'Наведение'],
      ['bg-primary-active', 'text-primary-fg', 'Нажатие'],
      ['bg-secondary', 'text-secondary-fg', 'Вторичное действие'],
      ['text-secondary-fg', 'bg-secondary', 'Подпись действия'],
      ['bg-secondary-hover', 'text-secondary-fg', 'Наведение'],
      ['bg-secondary-active', 'text-secondary-fg', 'Нажатие'],
    ],
  },
  {
    title: 'Акцент и приглушённый контент',
    samples: [
      ['bg-accent', 'text-accent-fg', 'Акцент и наведение ghost'],
      ['text-accent-fg', 'bg-accent', 'Текст на акценте'],
      ['bg-accent-hover', 'text-accent-fg', 'Усиление акцента'],
      ['text-muted', 'bg-muted-bg', 'Вспомогательный текст'],
      ['bg-muted-bg', 'text-muted', 'Второстепенный блок'],
      ['bg-skeleton', null, 'Заполнитель загрузки'],
    ],
  },
  {
    title: 'Успех',
    samples: [
      ['bg-success', 'text-success-fg', 'Насыщенная заливка'],
      ['text-success-fg', 'bg-success', 'Текст на заливке'],
      ['bg-success-bg', 'text-success-text', 'Фон сообщения'],
      ['text-success-text', 'bg-success-bg', 'Текст сообщения'],
      ['border-success-border', 'bg-success-bg', 'Граница сообщения'],
    ],
  },
  {
    title: 'Предупреждение',
    samples: [
      ['bg-warning', 'text-warning-fg', 'Насыщенная заливка'],
      ['text-warning-fg', 'bg-warning', 'Текст на заливке'],
      ['bg-warning-bg', 'text-warning-text', 'Фон сообщения'],
      ['text-warning-text', 'bg-warning-bg', 'Текст сообщения'],
      ['border-warning-border', 'bg-warning-bg', 'Граница сообщения'],
    ],
  },
  {
    title: 'Ошибка и опасное действие',
    samples: [
      ['bg-danger', 'text-danger-fg', 'Опасное действие'],
      ['text-danger-fg', 'bg-danger', 'Текст на заливке'],
      ['bg-danger-hover', 'text-danger-fg', 'Наведение'],
      ['bg-danger-active', 'text-danger-fg', 'Нажатие'],
      ['bg-danger-bg', 'text-danger-text', 'Фон сообщения'],
      ['text-danger-text', 'bg-danger-bg', 'Ошибка и рамка поля'],
      ['border-danger-border', 'bg-danger-bg', 'Граница сообщения'],
    ],
  },
  {
    title: 'Информация',
    samples: [
      ['bg-info', 'text-info-fg', 'Насыщенная заливка'],
      ['text-info-fg', 'bg-info', 'Текст на заливке'],
      ['bg-info-bg', 'text-info-text', 'Фон сообщения'],
      ['text-info-text', 'bg-info-bg', 'Текст сообщения'],
      ['border-info-border', 'bg-info-bg', 'Граница сообщения'],
    ],
  },
  {
    title: 'Границы и поля',
    samples: [
      ['border-border', 'bg-card', 'Обычная граница'],
      ['border-border-strong', 'bg-card', 'Выраженная граница'],
      ['border-border-subtle', 'bg-card', 'Разделитель'],
      ['bg-field', 'text-field-fg', 'Поле ввода'],
      ['text-field-fg', 'bg-field', 'Введённый текст'],
      ['border-field-border', 'bg-field', 'Граница поля'],
      ['text-placeholder', 'bg-field', 'Подсказка внутри поля'],
    ],
  },
  {
    title: 'Блокировка и фокус',
    samples: [
      ['bg-disabled', 'text-disabled-fg', 'Недоступный элемент'],
      ['text-disabled-fg', 'bg-disabled', 'Недоступная подпись'],
      ['border-disabled-border', 'bg-disabled', 'Граница при блокировке'],
      ['outline-focus', 'bg-card', 'Клавиатурный фокус'],
    ],
  },
  {
    title: 'Ссылки и выбор',
    samples: [
      ['text-link', 'bg-card', 'Ссылка'],
      ['text-link-hover', 'bg-card', 'Наведение на ссылку'],
      ['text-link-visited', 'bg-card', 'Посещённая ссылка'],
      ['bg-selected', 'text-selected-fg', 'Сохранённый выбор'],
      ['text-selected-fg', 'bg-selected', 'Текст выбранного пункта'],
    ],
  },
  {
    title: 'Поверхности над страницей',
    samples: [
      ['bg-overlay', null, 'Затемнение под диалогом'],
      ['bg-popover', 'text-popover-fg', 'Всплывающая панель'],
      ['text-popover-fg', 'bg-popover', 'Текст панели'],
    ],
  },
  {
    title: 'Постоянно тёмные поверхности',
    fixed: true,
    samples: [
      ['bg-header', 'text-on-dark', 'Шапка'],
      ['bg-nav', 'text-on-dark', 'Меню'],
      ['bg-nav-accent', 'text-on-dark', 'Наведение в меню'],
      ['bg-nav-active', 'text-on-dark', 'Текущий маршрут'],
      ['text-on-dark', 'bg-header', 'Подписи и контур'],
      ['text-link-on-dark', 'bg-welcome', 'Ссылка на тёмном фоне'],
      ['bg-welcome', 'text-on-dark', 'Стартовый экран'],
      ['text-code', 'bg-welcome', 'Код на стартовом экране'],
    ],
  },
] satisfies Array<{ title: string; fixed?: boolean; samples: Array<ColorSample> }>

export function colorName(utility: string) {
  return `--color-${utility.slice(utility.indexOf('-') + 1)}`
}
