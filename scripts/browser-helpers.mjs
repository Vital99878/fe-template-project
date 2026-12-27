import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

export async function openPreview(t, outDir) {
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

export async function mockProfile(page, url, name = 'Test') {
  await page.route(url + 'me', (route) => route.fulfill({ json: { id: '1', name } }))
}

// Непрозрачный текст на однотонных поверхностях. Canvas приводит также OKLCH
// к sRGB и учитывает альфа-канал фона и opacity самого элемента.
export async function contrast(element) {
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

export async function checkText(locator) {
  const { text } = await locator.evaluate(contrast)
  assert.ok(text >= 4.5, `${locator} — контраст текста ${text.toFixed(2)}`)
}

export async function checkControl(page, locator) {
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
