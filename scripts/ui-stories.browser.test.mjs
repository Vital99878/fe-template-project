import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkControl, checkText, openPreview } from './browser-helpers.mjs'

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
