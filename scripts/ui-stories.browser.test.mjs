import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { checkControl, checkText, openPreview } from './browser-helpers.mjs'

test('старые адреса историй сохранены в статическом индексе', () => {
  const { entries } = JSON.parse(readFileSync('storybook-static/index.json', 'utf8'))
  for (const id of [
    'shared-ui-button--playground',
    'shared-ui-button--matrix',
    'shared-ui-card--theme',
  ]) {
    assert.equal(entries[id]?.type, 'story', id)
  }
})

async function verifyStory(t, id, verify) {
  const { browser, url } = await openPreview(t, 'storybook-static')
  for (const theme of ['light', 'dark']) {
    const page = await browser.newPage({
      viewport: { width: 320, height: 780 },
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(5000)
    await page.goto(`${url}iframe.html?viewMode=story&id=${id}&globals=theme:${theme}`)
    await page.locator(`html[data-theme="${theme}"] #storybook-root > *`).first().waitFor()
    await verify(page)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    assert.equal(await page.evaluate(() => '__msw' in window), false)
    await page.close()
  }
}

test('Forms · нативные атрибуты, ошибка, описание и обход заблокированных полей', async (t) => {
  await verifyStory(t, 'forms-field--controls', async (page) => {
    const city = page.getByRole('textbox', { name: 'Город', exact: true })
    await checkControl(page, city)
    assert.deepEqual(
      await city.evaluate((input) => [
        input.id,
        input.name,
        input.size,
        input.required,
        input.getAttribute('aria-invalid'),
        input.getAttribute('aria-describedby'),
      ]),
      ['city', 'city', 18, true, 'true', 'delivery city-hint city-error'],
    )
    const error = page.getByText('Выберите город из списка')
    await checkText(error)
    assert.equal(
      await city.evaluate((el) => getComputedStyle(el).borderColor),
      await error.evaluate((el) => getComputedStyle(el).color),
    )
    await checkControl(page, page.getByRole('textbox', { name: 'Получатель' }))
    for (const name of ['Регион', 'Служебное примечание']) {
      const disabled = page.getByRole('textbox', { name })
      assert.ok(await disabled.isDisabled())
      await checkText(disabled)
    }
    const notes = page.getByLabel('Инструкции')
    await page.keyboard.press('Tab')
    assert.ok(await notes.evaluate((el) => el.matches(':focus-visible')))
    assert.deepEqual(await notes.evaluate((el) => [el.rows, el.maxLength]), [3, 200])
    await checkText(notes)
  })
})

test('Actions · кнопка выполняет действие, ссылки меняют маршрут только в доступном состоянии', async (t) => {
  await verifyStory(t, 'actions-links--navigation', async (page) => {
    const action = page.getByRole('button', { name: 'Добавить' })
    await checkControl(page, action)
    await page.keyboard.press('Enter')
    await page.getByText('Добавлено · 1').waitFor()
    const link = (name) => page.getByRole('link', { name })
    for (const name of [
      'Профиль',
      'Настройки',
      'Черновик',
      'Корзина',
      /История изменений/,
      'Помощь',
      'Подробности',
      'Ошибки',
      'Руководство',
    ]) {
      const current = link(name)
      await checkControl(page, current)
      if (name === 'Профиль' || name === 'Помощь') {
        await page.keyboard.press('Enter')
        await page.locator('a[aria-current="page"]').filter({ hasText: name }).waitFor()
        assert.equal(await current.getAttribute('aria-current'), 'page')
      }
    }
    const label = page.getByText(/История изменений/)
    assert.ok(
      await label.evaluate(
        (el) => el.clientWidth < el.scrollWidth && getComputedStyle(el).textOverflow === 'ellipsis',
      ),
    )
    for (const name of ['Команда', 'Отчёты', 'Закрытый раздел']) {
      const blocked = link(name)
      await checkText(blocked)
      assert.equal(await blocked.getAttribute('aria-disabled'), 'true')
      assert.equal(await blocked.getAttribute('href'), null)
      assert.equal(await blocked.getAttribute('aria-current'), null)
      assert.equal(await blocked.getAttribute('tabindex'), '-1')
      assert.ok(
        await blocked.evaluate(
          (el) => !el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })),
        ),
      )
    }
    assert.equal(await link('Отчёты').getAttribute('aria-busy'), 'true')
    await link('Отчёты').getByRole('status').waitFor()
    assert.equal(await link('Помощь').getAttribute('aria-current'), 'page')
  })
})

test('Layout · секции карточки и длинный текст помещаются на узком экране', async (t) => {
  await verifyStory(t, 'layout-card--narrow', async (page) => {
    await checkText(page.getByRole('heading', { name: 'Экспорт отчёта' }))
    await checkText(page.getByText('Формат CSV'))
    const code = page.getByText(/reports_annual_/)
    await checkText(code)
    assert.ok(await code.evaluate((el) => el.getClientRects().length > 1))
  })
})

test('Feedback · загрузка и повтор локальной ошибки без сетевого запроса', async (t) => {
  await verifyStory(t, 'feedback-status--loading', async (page) => {
    const spinners = page.getByRole('status', { name: /Загрузка/ })
    await spinners.first().waitFor()
    assert.equal(await spinners.count(), 3)
    const skeletons = page.locator('.bg-skeleton')
    assert.equal(await skeletons.count(), 3)
    for (const group of [spinners, skeletons]) {
      assert.ok(
        await group.evaluateAll((els) =>
          els.every((el) => getComputedStyle(el).animationName === 'none' && el.offsetWidth > 0),
        ),
      )
    }
  })
  await verifyStory(t, 'feedback-status--retry', async (page) => {
    const alert = page.getByRole('alert')
    await checkText(alert.getByText(/Соединение прервано/))
    await checkText(alert.getByText(/requestId/))
    const button = alert.getByRole('button', { name: 'Повторить' })
    await checkControl(page, button)
    await page.keyboard.press('Enter')
    await checkText(page.getByText('Повторных попыток · 1'))
    assert.ok(await button.evaluate((el) => el.matches(':focus-visible')))
  })
})
