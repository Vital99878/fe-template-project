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
