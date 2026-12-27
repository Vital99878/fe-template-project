import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkControl, checkText, contrast, mockProfile, openPreview } from './browser-helpers.mjs'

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

test('профиль после GET /me помещается в окно, включая длинное имя и заполнители', async (t) => {
  const { browser, url } = await openPreview(t, 'dist')
  for (const colorScheme of themes)
    for (const width of widths) {
      for (const name of ['Test', 'W'.repeat(120)]) {
        const page = await browser.newPage({
          colorScheme,
          viewport: { width, height: 720 },
          reducedMotion: width === 320 ? 'reduce' : 'no-preference',
        })
        await mockProfile(page, url, name)
        await page.goto(url + 'profile/me')
        const title = page.getByText(name, { exact: true })
        await checkText(title)
        const [scroll, client] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ])
        assert.ok(
          scroll <= client,
          `${colorScheme} · ${width} px · имя ${name.length} · ширина ${scroll} > ${client}`,
        )
        assert.equal(await title.evaluate((el) => el.scrollWidth <= el.clientWidth), true)
        const skeletons = page.locator('.bg-skeleton')
        assert.equal(await skeletons.count(), 4)
        assert.ok(
          await skeletons.evaluateAll((els) =>
            els.every((el) => {
              const parent = el.parentElement
              const rect = el.getBoundingClientRect()
              const bounds = parent.getBoundingClientRect()
              return (
                rect.left >= bounds.left &&
                rect.right <= bounds.right - parseFloat(getComputedStyle(parent).paddingRight) + 0.5
              )
            }),
          ),
        )
        const controls = [
          ...['Primary', 'Secondary', 'Ghost', 'Danger'].map((name) =>
            page.getByRole('button', { name }),
          ),
          page.getByLabel('some'),
          page.getByLabel('О себе'),
        ]
        await page.getByRole('button', { name: 'Dark' }).focus()
        for (const control of controls) {
          await step(page, control)
          await checkText(control)
        }
        for (const control of controls.slice(0, -1).reverse())
          await step(page, control, 'Shift+Tab')
        assert.equal(await page.evaluate(() => window.scrollX), 0)
        await page.close()
      }
    }
})

test('PageQueryGuard показывает загрузку, передаёт ошибку границе и восстанавливает профиль', async (t) => {
  const { browser, url } = await openPreview(t, 'dist')
  for (const colorScheme of themes) {
    const page = await browser.newPage({ colorScheme, viewport: { width: 320, height: 720 } })
    page.setDefaultTimeout(7500)
    const gate = Promise.withResolvers()
    const message = 'Сбой ответа ' + 'X'.repeat(90)
    await mockProfile(page, url, 'После повтора')
    let requests = 0
    await page.route(url + 'me', async (route) => {
      requests++
      await gate.promise
      if (requests <= 2) await route.fulfill({ status: 500, json: { message } })
      else await route.fallback()
    })
    await page.goto(url + 'profile/me')
    try {
      await checkText(page.getByRole('status').filter({ hasText: 'Загрузка…' }))
    } finally {
      gate.resolve()
    }
    await checkText(page.getByRole('heading', { name: 'Что-то пошло не так' }))
    await checkText(page.getByText(message))
    assert.equal(requests, 2)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    const retry = page.getByRole('button', { name: 'Повторить' })
    await checkControl(page, retry)
    await page.keyboard.press('Enter')
    await checkText(page.getByText('После повтора', { exact: true }))
    assert.equal(requests, 3)
    await page.close()
  }
})
