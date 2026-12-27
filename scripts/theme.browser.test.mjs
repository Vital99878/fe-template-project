import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { preview } from 'vite'

async function openPreview(t, outDir) {
  const server = await preview({
    configFile: false,
    build: { outDir },
    preview: { host: '127.0.0.1', port: 0 },
  })
  t.after(() => server.close())
  const browser = await chromium.launch()
  t.after(() => browser.close())
  return { browser, url: server.resolvedUrls.local[0] }
}

function documentTheme() {
  const root = document.documentElement
  return {
    theme: root.dataset.theme,
    dark: root.classList.contains('dark'),
    scheme: getComputedStyle(root).colorScheme,
    background: getComputedStyle(document.body).backgroundColor,
  }
}

test('тема до старта React, после монтирования и при перезагрузке', async (t) => {
  const { browser, url } = await openPreview(t, 'dist')
  for (const [saved, os, expected] of [
    ['dark', 'light', 'dark'],
    ['light', 'dark', 'light'],
    ['unknown', 'dark', 'dark'],
    ['system', 'dark', 'dark'],
    ['denied', 'dark', 'dark'],
    ['noMedia', 'dark', 'light'],
  ]) {
    const page = await browser.newPage({ colorScheme: os })
    await page.addInitScript((value) => {
      if (value === 'denied') {
        Storage.prototype.getItem = () => {
          throw new DOMException('Denied', 'SecurityError')
        }
      } else if (value === 'noMedia') {
        window.matchMedia = undefined
      } else if (!localStorage.getItem('theme:mode')) {
        localStorage.setItem('theme:mode', value)
      }
    }, saved)

    // Блокируем модуль приложения, оставляя доступными HTML и CSS.
    let gate
    await page.route('**/assets/*.js', async (route) => {
      await gate.promise
      await route.continue()
    })
    for (const reload of [false, true]) {
      gate = Promise.withResolvers()
      if (reload) await page.reload({ waitUntil: 'commit' })
      else await page.goto(url, { waitUntil: 'commit' })
      await page.waitForFunction(
        () =>
          document.querySelector('#app') && document.querySelector('link[rel="stylesheet"]')?.sheet,
      )
      const early = await page.evaluate(documentTheme)
      assert.equal(await page.evaluate(() => document.querySelector('#app').childElementCount), 0)
      assert.equal(early.theme, expected, saved)
      assert.equal(early.dark, expected === 'dark')
      assert.equal(early.scheme, expected)
      assert.notEqual(early.background, 'rgba(0, 0, 0, 0)')
      gate.resolve()

      const mode = saved === 'light' || saved === 'dark' ? saved : 'system'
      await page.getByRole('button', { name: new RegExp(mode, 'i'), pressed: true }).waitFor()
      assert.deepEqual(await page.evaluate(documentTheme), early, saved)
    }
    await page.close()
  }
})

test('System следует за ОС, ручной выбор сразу меняет документ', async (t) => {
  const { browser, url } = await openPreview(t, 'dist')
  const page = await browser.newPage({ colorScheme: 'light' })
  await page.goto(url)
  const system = page.getByRole('button', { name: 'System', pressed: true })
  await system.waitFor()
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.locator('html.dark[data-theme="dark"]').waitFor()
  await system.waitFor()
  await page.getByRole('button', { name: 'Light' }).click()
  assert.equal((await page.evaluate(documentTheme)).scheme, 'light')
  await page.getByRole('button', { name: 'System' }).click()
  assert.equal((await page.evaluate(documentTheme)).scheme, 'dark')
  assert.equal(await page.evaluate(() => localStorage.getItem('theme:mode')), 'system')
})

// Непрозрачный текст на однотонных поверхностях. Canvas приводит также OKLCH
// к sRGB и учитывает альфа-канал фона и opacity самого элемента.
async function contrast(element) {
  await Promise.all(element.getAnimations().map((animation) => animation.finished))
  const ctx = document.createElement('canvas').getContext('2d')
  const style = getComputedStyle(element)
  const layers = []
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    layers.unshift(getComputedStyle(parent).backgroundColor)
  }

  function paint(color, opacity = 1) {
    ctx.globalAlpha = opacity
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
  }

  function luminance(color, opacity) {
    paint('white')
    for (const layer of layers) paint(layer)
    paint(color, opacity)
    const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (value) => {
      const c = value / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  const opacity = Number(style.opacity)
  return {
    text: ratio(luminance(style.color, opacity), luminance(style.backgroundColor, opacity)),
    focus:
      style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2
        ? ratio(luminance(style.outlineColor, opacity), luminance('transparent'))
        : 0,
  }
}

async function checkText(locator) {
  const { text } = await locator.evaluate(contrast)
  assert.ok(text >= 4.5, `${locator} — контраст текста ${text.toFixed(2)}`)
}

async function checkControl(page, locator) {
  await checkText(locator)
  await locator.hover()
  await checkText(locator)
  await page.mouse.move(0, 0)
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press('Tab')
    if (await locator.evaluate((element) => element.matches(':focus-visible'))) {
      const { focus } = await locator.evaluate(contrast)
      assert.ok(focus >= 3, `${locator} — контраст фокуса ${focus.toFixed(2)}`)
      await checkText(locator)
      return
    }
  }
  assert.fail(`Tab не достиг ${locator}`)
}

test('контраст и фокус на главной и в профиле в обеих темах', async (t) => {
  const { browser, url } = await openPreview(t, 'dist')
  for (const colorScheme of ['light', 'dark']) {
    const page = await browser.newPage({ colorScheme })
    await page.route(url + 'me', (route) => route.fulfill({ json: { id: '1', name: 'Test' } }))
    await page.goto(url)
    await checkText(page.locator('body'))
    await checkText(page.locator('code'))
    await page.getByRole('button', { name: 'Open menu' }).click()
    await checkControl(page, page.getByRole('link', { name: 'Home', exact: true }))
    await page.getByRole('button', { name: 'Close menu' }).click()
    for (const name of ['System', 'Light', 'Dark']) {
      await checkControl(page, page.getByRole('button', { name }))
    }
    for (const name of ['Learn React', 'Learn TanStack', 'Profile']) {
      await checkControl(page, page.getByRole('link', { name }))
    }
    await page.keyboard.press('Enter')
    for (const name of ['Primary', 'Secondary', 'Ghost', 'Danger']) {
      await checkControl(page, page.getByRole('button', { name }))
    }
    await checkControl(page, page.getByLabel('some'))
    await checkControl(page, page.getByLabel('О себе'))
    await page.close()
  }
})

test('панель Storybook меняет фон и кнопку и сохраняет тему при смене истории', async (t) => {
  const { browser, url } = await openPreview(t, 'storybook-static')
  const page = await browser.newPage()
  await page.addInitScript(() => {
    if (window === window.top) localStorage.setItem('theme:mode', 'system')
  })
  await page.goto(url + '?path=/story/shared-ui-button--playground')
  const frame = page.frameLocator('#storybook-preview-iframe')

  async function switchTo(title) {
    await page.getByRole('button', { name: /Тема превью/ }).click()
    await page.getByText(title, { exact: true }).click()
  }

  async function colors(name, theme) {
    await frame.locator(`html[data-theme="${theme}"]`).waitFor()
    const button = frame.getByRole('button', { name, exact: true })
    await checkText(button)
    const root = frame.locator('html')
    const doc = await root.evaluate(documentTheme)
    assert.equal(doc.scheme, theme)
    assert.equal(doc.dark, theme === 'dark')
    assert.equal(await root.evaluate(() => '__msw' in window), false)
    assert.equal(await page.evaluate(() => localStorage.getItem('theme:mode')), 'system')
    return button.evaluate((element) => ({
      page: getComputedStyle(document.body).backgroundColor,
      fill: getComputedStyle(element).backgroundColor,
      text: getComputedStyle(element).color,
    }))
  }

  const light = await colors('Button', 'light')
  await switchTo('Dark')
  const dark = await colors('Button', 'dark')
  for (const key of ['page', 'fill', 'text']) assert.notEqual(dark[key], light[key], key)
  await page.getByText('Matrix', { exact: true }).click()
  assert.deepEqual(await colors('Primary', 'dark'), dark)
  await switchTo('Light')
  assert.deepEqual(await colors('Primary', 'light'), light)
  await switchTo('Dark')
  assert.deepEqual(await colors('Primary', 'dark'), dark)
  await page.getByText('Playground', { exact: true }).click()
  assert.deepEqual(await colors('Button', 'dark'), dark)
  await switchTo('Light')
  assert.deepEqual(await colors('Button', 'light'), light)
})

test('варианты Button, поля и ссылки на Card в обеих темах Storybook', async (t) => {
  const { browser, url } = await openPreview(t, 'storybook-static')
  const page = await browser.newPage({ viewport: { width: 360, height: 720 } })
  for (const theme of ['light', 'dark']) {
    async function openStory(id) {
      await page.goto(`${url}iframe.html?viewMode=story&id=shared-ui-${id}&globals=theme:${theme}`)
      await page.locator(`html[data-theme="${theme}"]`).waitFor()
    }
    await openStory('button--playground')
    await checkControl(page, page.getByRole('button', { name: 'Button', exact: true }))
    await openStory('button--matrix')
    for (const name of ['Primary', 'Secondary', 'Ghost', 'Danger']) {
      await checkControl(page, page.getByRole('button', { name }))
    }
    const disabled = page.getByRole('button', { name: 'Disabled' })
    assert.ok(await disabled.isDisabled())
    await checkText(disabled)
    await page.locator('button[disabled][aria-busy="true"]').getByRole('status').waitFor()
    const label = page.getByText(/Очень длинный текст кнопки/)
    assert.ok(
      await label.evaluate(
        (el) => el.scrollWidth > el.clientWidth && getComputedStyle(el).textOverflow === 'ellipsis',
      ),
    )

    await openStory('card--theme')
    await checkText(page.getByRole('heading', { name: 'Профиль' }))
    for (const name of ['Профиль', 'Описание', 'Ошибки']) {
      await checkControl(page, page.getByRole('link', { name }))
    }
    const input = page.getByRole('textbox', { name: 'Город' })
    await checkControl(page, input)
    assert.equal(await input.getAttribute('aria-invalid'), 'true')
    const error = page.getByText('Укажите город')
    await checkText(error)
    assert.equal(
      await input.evaluate((el) => getComputedStyle(el).borderColor),
      await error.evaluate((el) => getComputedStyle(el).color),
    )
    await checkControl(page, page.getByRole('textbox', { name: 'Описание' }))
    await checkText(page.getByText('Необязательно'))
  }
})
