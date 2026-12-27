import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { checkText, contrast, openPreview } from './browser-helpers.mjs'

const stories = [
  'colors',
  'typography',
  'spacing',
  'radius',
  'shadows',
  'sizing',
  'motion',
  'opacity',
  'layers',
  'breakpoints',
]
const themes = ['light', 'dark']

async function openStory(page, url, story, theme) {
  await page.goto(
    `${url}iframe.html?viewMode=story&id=foundations--${story}&globals=theme:${theme}`,
  )
  await page.locator(`html[data-theme="${theme}"] main`).waitFor()
}

function samples() {
  const root = getComputedStyle(document.documentElement)
  const probe = document.createElement('span')
  document.body.append(probe)
  const properties = {
    bg: 'backgroundColor',
    text: 'color',
    border: 'borderTopColor',
    outline: 'outlineColor',
  }
  const rows = [...document.querySelectorAll('[data-role]')].map((row) => {
    const name = row.dataset.role
    const style = getComputedStyle(row.querySelector('[data-sample]'))
    const classes = row.querySelector('code:last-child').textContent.split(' ')
    const matches = classes.map((utility) => {
      const prefix = utility.split('-')[0]
      const token = '--color-' + utility.slice(prefix.length + 1)
      probe.style.color = 'var(' + token + ')'
      return (
        root.getPropertyValue(token).trim() &&
        style[properties[prefix]] === getComputedStyle(probe).color
      )
    })
    return {
      name,
      value: root.getPropertyValue(name).trim(),
      output: row.querySelector('output').textContent,
      applied: matches.every(Boolean),
    }
  })
  probe.remove()
  return rows
}

test('Colors отражает роли CSS, пары и смену темы без перезагрузки', async (t) => {
  const css = readFileSync('src/app/styles/tokens/colors.css', 'utf8')
  const names = Array.from(css.matchAll(/^\s*(--color-[\w-]+):/gm), ([, name]) => name).sort()
  const { browser, url } = await openPreview(t, 'storybook-static')
  const page = await browser.newPage()
  await page.goto(url + '?path=/story/foundations--colors')
  const frame = page.frameLocator('#storybook-preview-iframe')
  const root = frame.locator('html')
  // Заголовок уже виден в фазе completing. Смена истории в этот момент
  // может прервать рендер и заставить Storybook перезагрузить iframe.
  async function waitForStory(id) {
    await page.waitForFunction((storyId) => {
      const channel = window.__STORYBOOK_ADDONS_CHANNEL__
      const phase = channel?.last('storyRenderPhaseChanged')?.[0]
      const result = channel?.last('storyFinished')?.[0]
      return (
        phase?.storyId === storyId &&
        phase.newPhase === 'finished' &&
        result?.storyId === storyId &&
        result.status === 'success'
      )
    }, id)
  }

  await frame.locator('[data-role]').first().waitFor()
  await waitForStory('foundations--colors')
  await root.evaluate((el) => {
    el.dataset.testId = 'live'
  })

  async function palette(theme) {
    await frame.locator(`html[data-theme="${theme}"] [data-role]`).first().waitFor()
    await waitForStory('foundations--colors')
    const rows = await root.evaluate(samples)
    assert.deepEqual(rows.map((row) => row.name).sort(), names)
    assert.equal(await root.getAttribute('data-test-id'), 'live')
    for (const { name, value, output, applied } of rows) {
      assert.ok(value && !value.includes('var('), name)
      assert.equal(output, value, name)
      assert.ok(applied, name)
    }
    return Object.fromEntries(rows.map(({ name, value }) => [name, value]))
  }

  async function switchTo(title) {
    await page.getByRole('button', { name: /Тема превью/ }).click()
    await page.getByText(title, { exact: true }).click()
  }

  const light = await palette('light')
  await switchTo('Dark')
  const dark = await palette('dark')
  const fixed = [
    'header',
    'nav',
    'nav-accent',
    'nav-active',
    'on-dark',
    'link-on-dark',
    'welcome',
    'code',
  ]
  assert.deepEqual(
    names.filter((name) => light[name] === dark[name]),
    fixed.map((name) => '--color-' + name).sort(),
  )
  await page.getByText('Typography', { exact: true }).click()
  await frame.getByRole('heading', { name: 'Типографика' }).waitFor()
  await waitForStory('foundations--typography')
  await page.getByText('Colors', { exact: true }).click()
  assert.deepEqual(await palette('dark'), dark)
  await switchTo('Light')
  assert.deepEqual(await palette('light'), light)
})

test('Card, поля и вторичные действия меняют фон независимо, пары сохраняют контраст', async (t) => {
  const { browser, url } = await openPreview(t, 'storybook-static')
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  for (const theme of themes) {
    await openStory(page, url, 'colors', theme)
    const card = page.locator('[data-example="controls"]')
    await card.waitFor()
    for (const role of ['card', 'field', 'secondary']) {
      const { before, after, restored, probe } = await card.evaluate((card, role) => {
        const root = document.documentElement
        const original = root.getAttribute('style')
        const nodes = [
          card,
          card.querySelector('input'),
          card.querySelector('textarea'),
          ...card.querySelectorAll('button,a'),
        ]
        const read = () => nodes.map((node) => getComputedStyle(node).backgroundColor)
        const probe = 'rgb(1, 2, 3)'
        const before = read()
        let after
        try {
          root.style.setProperty('--color-' + role, probe)
          after = read()
        } finally {
          if (original === null) root.removeAttribute('style')
          else root.setAttribute('style', original)
        }
        return { before, after, restored: read(), probe }
      }, role)
      const bindings = ['card', 'field', 'field', 'primary', 'secondary', 'secondary']
      assert.equal(before.length, bindings.length)
      assert.ok(!before.includes(probe))
      assert.deepEqual(
        after,
        before.map((bg, i) => (bindings[i] === role ? probe : bg)),
        role,
      )
      assert.deepEqual(restored, before)
    }
    let minimum = Infinity
    for (const sample of await page.locator('[data-sample="text"]').all()) {
      const { text } = await sample.evaluate(contrast)
      const role = await sample.evaluate((el) => el.parentElement.dataset.role)
      assert.ok(text >= 4.5, `${theme} ${role} ${text}`)
      minimum = Math.min(minimum, text)
    }
    const { focus } = await page.locator('[data-sample="outline"]').evaluate(contrast)
    assert.ok(focus >= 3)
    t.diagnostic(
      `${theme} · минимум текста ${minimum.toFixed(2)}, фокус на карточке ${focus.toFixed(2)}`,
    )
  }
})

test('витрина от 320 px, размеры контролов, тени и порядок слоёв', async (t) => {
  const { browser, url } = await openPreview(t, 'storybook-static')
  const page = await browser.newPage({ viewport: { width: 320, height: 720 } })
  const folder = 'src/app/styles/tokens'
  const declared = new Set(
    readdirSync(folder)
      .filter((name) => name.endsWith('.css'))
      .flatMap((name) => {
        const css = readFileSync(folder + '/' + name, 'utf8')
        return Array.from(css.matchAll(/^\s*(--[\w-]+):/gm), ([, token]) => token)
      }),
  )
  for (const theme of themes) {
    const covered = new Set()
    for (const story of stories) {
      await openStory(page, url, story, theme)
      const { problems, names } = await page.evaluate(() => {
        const errors = []
        if (document.documentElement.scrollWidth > innerWidth)
          errors.push('горизонтальная прокрутка')
        const root = getComputedStyle(document.documentElement)
        for (const el of document.querySelectorAll('[data-token]')) {
          const token = el.dataset.token
          const value = root.getPropertyValue(token).trim()
          if (!value || value.includes('var(') || value !== el.textContent) errors.push(token)
        }
        for (const row of document.querySelectorAll('[data-size]')) {
          const height = (selector) => row.querySelector(selector).getBoundingClientRect().height
          if (height('button') !== height('input') || height('[role=status]') >= height('input'))
            errors.push(row.dataset.size)
        }
        const names = Array.from(
          document.querySelectorAll('[data-role], [data-token]'),
          (el) => el.dataset.role ?? el.dataset.token,
        )
        return { problems: errors, names }
      })
      for (const token of names) covered.add(token)
      assert.deepEqual(problems, [], theme + ' ' + story)
      if (story === 'sizing') {
        for (const selector of ['input', 'button', '[role=status]']) {
          const heights = await page
            .locator('[data-size] ' + selector)
            .evaluateAll((els) => els.map((el) => el.offsetHeight))
          assert.equal(heights.length, 3)
          assert.ok(heights[0] > 0 && heights[0] < heights[1] && heights[1] < heights[2])
        }
      }
      if (story === 'layers') {
        const order = await page
          .locator('[data-layer]')
          .evaluateAll((els) => els.map((el) => Number(getComputedStyle(el).zIndex)))
        assert.equal(order.length, 5)
        assert.ok(order.every((z, i) => i === 0 || z > order[i - 1]))
      }
      if (story === 'shadows' || story === 'radius') {
        const styles = await page
          .locator('main li > div')
          .evaluateAll(
            (els, property) => els.map((el) => getComputedStyle(el)[property]),
            story === 'shadows' ? 'boxShadow' : 'borderRadius',
          )
        assert.equal(styles.length, story === 'shadows' ? 4 : 3)
        assert.equal(new Set(styles).size, styles.length)
        assert.ok(!styles.includes('none') && !styles.includes('0px'))
      }
    }
    assert.deepEqual(covered, declared, theme)
  }
})

test('пороги собранной сетки совпадают с CSS, движение можно отключить', async (t) => {
  const { browser, url } = await openPreview(t, 'storybook-static')
  const page = await browser.newPage({ reducedMotion: 'no-preference' })
  await openStory(page, url, 'breakpoints', 'light')
  const thresholds = await page
    .locator('[data-token]')
    .evaluateAll((els) =>
      els.map(
        (el) =>
          parseFloat(el.textContent) *
          parseFloat(getComputedStyle(document.documentElement).fontSize),
      ),
    )
  assert.equal(thresholds.length, 4)
  for (const [index, width] of thresholds.entries()) {
    for (const delta of [-1, 0]) {
      await page.setViewportSize({ width: width + delta, height: 720 })
      const count = await page
        .locator('[data-grid]')
        .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)
      assert.equal(count, index + 2 + delta)
    }
  }

  await openStory(page, url, 'motion', 'light')
  const bars = page.locator('[data-motion]')
  const durations = () =>
    bars.evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).transitionDuration)))
  const animations = () =>
    page
      .locator('main')
      .evaluate((el) => el.getAnimations({ subtree: true }).map((a) => a.animationName))
  const initial = await durations()
  assert.ok(initial[0] > 0 && initial[1] > initial[0])
  assert.ok((await animations()).includes('skeleton'))
  assert.ok((await animations()).includes('spin'))
  const start = await bars.first().boundingBox()
  await page.getByRole('button', { name: 'Запустить' }).click()
  await bars.evaluateAll((els) =>
    Promise.all(els.flatMap((el) => el.getAnimations().map((a) => a.finished))),
  )
  assert.ok((await bars.first().boundingBox()).x > start.x)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('[data-token="--animate-pulse"]').filter({ hasText: 'none' }).waitFor()
  assert.deepEqual(await durations(), [0, 0])
  await page.getByRole('button', { name: 'Вернуть' }).click()
  assert.equal((await bars.first().boundingBox()).x, start.x)
  assert.deepEqual(await animations(), [])
})

test('у кнопок различаются наведение, нажатие, блокировка, загрузка и выбор', async (t) => {
  const { browser, url } = await openPreview(t, 'storybook-static')
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const fill = (locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor)
  for (const theme of themes) {
    await page.goto(
      url + 'iframe.html?viewMode=story&id=shared-ui-button--matrix&globals=theme:' + theme,
    )
    await page.locator(`html[data-theme="${theme}"] #storybook-root button`).first().waitFor()
    for (const name of ['Primary', 'Secondary', 'Ghost', 'Danger']) {
      const button = page.getByRole('button', { name })
      await page.mouse.move(0, 0)
      const base = await fill(button)
      await button.hover()
      const hover = await fill(button)
      await page.mouse.down()
      try {
        await checkText(button)
        assert.equal(new Set([base, hover, await fill(button)]).size, 3, name)
      } finally {
        await page.mouse.up()
      }
    }
    const loading = page.locator('button[aria-busy=true]')
    const disabled = page.getByRole('button', { name: 'Disabled' })
    assert.notEqual(await fill(loading), await fill(disabled))
    assert.ok(await loading.isDisabled())
    assert.equal(
      await loading.evaluate((el) => getComputedStyle(el.firstElementChild).opacity),
      '0',
    )
    const width = await loading.evaluate((el) => el.offsetWidth)
    assert.equal(
      await loading.evaluate((el) => {
        const clone = el.cloneNode(true)
        clone.lastElementChild.remove()
        clone.firstElementChild.style.opacity = '1'
        el.after(clone)
        const width = clone.offsetWidth
        clone.remove()
        return width
      }),
      width,
    )
  }

  const app = await openPreview(t, 'dist')
  const home = await app.browser.newPage({ reducedMotion: 'reduce' })
  await home.goto(app.url)
  for (const theme of themes) {
    const button = home.getByRole('button', { name: new RegExp(theme, 'i') })
    await button.click()
    await home.mouse.move(0, 0)
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    assert.notEqual(await fill(button), await fill(home.getByRole('button', { name: 'System' })))
    await checkText(button)
  }
})
