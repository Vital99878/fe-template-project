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
