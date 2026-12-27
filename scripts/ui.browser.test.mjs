import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkText, contrast, mockProfile, openPreview } from './browser-helpers.mjs'

const widths = [320, 360, 1280]
const themes = ['light', 'dark']

async function focused(locator) {
  const { focus } = await locator.evaluate(contrast)
  assert.ok(focus >= 3, `${locator} · контраст контура ${focus}`)
  assert.ok(
    await locator.evaluate((el) => {
      const rect = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      const gap = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth)
      const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
      return (
        el.matches(':focus-visible') &&
        el.contains(hit) &&
        rect.left >= gap &&
        rect.right + gap <= innerWidth &&
        rect.top >= gap &&
        rect.bottom + gap <= innerHeight
      )
    }),
    `Видимый фокус на ${locator}`,
  )
}

async function step(page, locator, key = 'Tab') {
  await page.keyboard.press(key)
  await focused(locator)
}

test('закрытое меню пропускает Tab в обе стороны, открытое управляет фокусом', async (t) => {
  const { browser, url } = await openPreview(t, 'dist')
  for (const colorScheme of themes)
    for (const width of widths) {
      const page = await browser.newPage({
        colorScheme,
        viewport: { width, height: 720 },
        reducedMotion: width === 320 ? 'reduce' : 'no-preference',
      })
      await mockProfile(page, url)
      await page.goto(url)
      const opener = page.getByRole('button', { name: 'Open menu' })
      const dark = page.getByRole('button', { name: 'Dark' })
      const first = page.getByRole('link', { name: 'Learn React' })
      const panel = page.locator('aside')
      const close = panel.getByRole('button', { name: 'Close menu' })
      const home = panel.getByRole('link', { name: 'Home' })
      await first.waitFor()

      async function closed() {
        assert.equal(await opener.getAttribute('aria-expanded'), 'false')
        assert.equal(await panel.evaluate((el) => el.inert), true)
        assert.equal(await home.count(), 0)
        assert.equal(await close.count(), 0)
        await panel.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
      }
      async function open(key) {
        await page.keyboard.press(key)
        assert.equal(await opener.getAttribute('aria-expanded'), 'true')
        await panel.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
        await focused(close)
      }

      for (const target of [
        opener,
        page.getByRole('link', { name: 'TanStack Logo' }),
        page.getByRole('button', { name: 'System' }),
        page.getByRole('button', { name: 'Light' }),
        dark,
        first,
      ])
        await step(page, target)
      await step(page, dark, 'Shift+Tab')
      await closed()
      assert.ok(await panel.getAttribute('id'))
      assert.equal(await opener.getAttribute('aria-controls'), await panel.getAttribute('id'))
      await panel.locator('a').evaluate((el) => el.focus())
      await focused(dark)

      await opener.focus()
      await open('Enter')
      await step(page, home)
      await checkText(home)
      await step(page, close, 'Shift+Tab')
      await page.keyboard.press('Escape')
      await closed()
      await focused(opener)

      await open('Space')
      await page.keyboard.press('Enter')
      await closed()
      await focused(opener)

      await open('Enter')
      await step(page, home)
      await page.keyboard.press('Tab')
      await closed()
      await focused(first)
      await opener.focus()
      await open('Enter')
      await page.keyboard.press('Shift+Tab')
      await closed()
      await focused(dark)

      await page.goto(url + 'profile/me')
      await page.getByText('Test', { exact: true }).waitFor()
      await step(page, opener)
      await open('Enter')
      await step(page, home)
      await checkText(home)
      await page.keyboard.press('Enter')
      await first.waitFor()
      await closed()
      await focused(opener)
      assert.equal(page.url(), url)
      await page.close()
    }
})
