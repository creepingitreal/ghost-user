import { test, expect } from '@playwright/test'
import { readJson } from './play.js'

const nexus = readJson('packs/nexus-breach/pack.json')
const taskRoute = './nexus-breach/basic/count-user-columns'
const acquiredClueRoute = `./nexus-breach/${nexus.tracks[0].id}/${nexus.tracks[0].tasks[1].id}`
const routes = ['./', './nexus-breach', './about', './how-to-play', './guide', './guide/example', taskRoute]

async function contrastFailures(page, scope = 'body') {
  return page.evaluate((scopeSelector) => {
    const root = document.querySelector(scopeSelector)
    if (!root) throw new Error(`Contrast audit scope not found: ${scopeSelector}`)

    const parseColor = (value) => {
      const [r, g, b, a = 1] = value.match(/[\d.]+/g).map(Number)
      return [r, g, b, a]
    }
    const composite = (foreground, background) => {
      const alpha = foreground[3] + background[3] * (1 - foreground[3])
      if (!alpha) return [0, 0, 0, 0]
      return [
        (foreground[0] * foreground[3] + background[0] * background[3] * (1 - foreground[3])) / alpha,
        (foreground[1] * foreground[3] + background[1] * background[3] * (1 - foreground[3])) / alpha,
        (foreground[2] * foreground[3] + background[2] * background[3] * (1 - foreground[3])) / alpha,
        alpha,
      ]
    }
    const luminance = ([r, g, b]) => {
      const linear = [r, g, b].map((value) => {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
    }
    const contrast = (foreground, background) => {
      const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
      return (lighter + 0.05) / (darker + 0.05)
    }
    const backgroundFor = (element) => {
      let background = [0, 0, 0, 0]
      const layers = []
      for (let current = element; current; current = current.parentElement) {
        layers.push(parseColor(getComputedStyle(current).backgroundColor))
      }
      for (const color of layers.reverse()) {
        if (color[3]) background = composite(color, background)
      }
      return background
    }

    const failures = []
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue
      const element = node.parentElement
      if (
        !element ||
        element.closest('[aria-hidden="true"], :disabled, [aria-disabled="true"]') ||
        !element.getClientRects().length
      ) {
        continue
      }

      let visible = true
      for (let current = element; current; current = current.parentElement) {
        const style = getComputedStyle(current)
        if (style.visibility === 'hidden' || Number(style.opacity) < 0.05) {
          visible = false
          break
        }
      }
      if (!visible) continue

      const style = getComputedStyle(element)
      const background = backgroundFor(element)
      const foreground = composite(parseColor(style.color), background)
      const size = parseFloat(style.fontSize)
      const large = size >= 24 || (Number(style.fontWeight) >= 700 && size >= 18.67)
      const threshold = large ? 3 : 4.5
      const ratio = contrast(foreground, background)
      if (ratio < threshold) {
        failures.push({
          text: node.textContent.trim().slice(0, 45),
          selector: `${element.tagName.toLowerCase()}${element.className ? `.${String(element.className).trim().replace(/\s+/g, '.')}` : ''}`,
          ratio: Number(ratio.toFixed(2)),
          threshold,
          foreground: style.color,
          background: `rgba(${background.join(',')})`,
        })
      }
    }
    return failures
  }, scope)
}

async function boundaryContrastFailures(page, scope = 'body') {
  return page.evaluate((scopeSelector) => {
    const root = document.querySelector(scopeSelector)
    if (!root) throw new Error(`Boundary audit scope not found: ${scopeSelector}`)

    const parseColor = (value) => {
      const [r, g, b, a = 1] = value.match(/[\d.]+/g).map(Number)
      return [r, g, b, a]
    }
    const composite = (foreground, background) => {
      const alpha = foreground[3] + background[3] * (1 - foreground[3])
      if (!alpha) return [0, 0, 0, 0]
      return [
        (foreground[0] * foreground[3] + background[0] * background[3] * (1 - foreground[3])) / alpha,
        (foreground[1] * foreground[3] + background[1] * background[3] * (1 - foreground[3])) / alpha,
        (foreground[2] * foreground[3] + background[2] * background[3] * (1 - foreground[3])) / alpha,
        alpha,
      ]
    }
    const luminance = ([r, g, b]) => {
      const linear = [r, g, b].map((value) => {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
    }
    const contrast = (foreground, background) => {
      const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
      return (lighter + 0.05) / (darker + 0.05)
    }
    const backgroundFor = (element) => {
      let background = [0, 0, 0, 0]
      const layers = []
      for (let current = element; current; current = current.parentElement) {
        layers.push(parseColor(getComputedStyle(current).backgroundColor))
      }
      for (const color of layers.reverse()) {
        if (color[3]) background = composite(color, background)
      }
      return background
    }

    const failures = []
    const selector =
      'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [role="button"], [role="checkbox"], [role="radio"], [role="tab"], [role="alertdialog"], .cm-box, .hint-panel, .sol-panel'
    const controls = [...(root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)]
    for (const element of controls) {
      if (!element.getClientRects().length || element.closest('[aria-hidden="true"], [aria-disabled="true"]')) {
        continue
      }

      const style = getComputedStyle(element)
      const background = backgroundFor(element)
      for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
        if (style[`border${side}Style`] === 'none' || parseFloat(style[`border${side}Width`]) === 0) continue

        const color = parseColor(style[`border${side}Color`])
        const foreground = composite(color, background)
        const ratio = contrast(foreground, background)
        if (ratio < 3) {
          failures.push({
            selector: `${element.tagName.toLowerCase()}${element.className ? `.${String(element.className).trim().replace(/\s+/g, '.')}` : ''}`,
            side: side.toLowerCase(),
            ratio: Number(ratio.toFixed(2)),
            foreground: style[`border${side}Color`],
            background: `rgba(${background.join(',')})`,
          })
        }
      }
    }
    return failures
  }, scope)
}

async function setLightTheme(page) {
  await page.addInitScript(() => localStorage.setItem('theme_pref_v1', 'light'))
}

async function expectLightThemeSettled(page) {
  await expect(page.locator('body')).toHaveClass(/light/)
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(248, 250, 248)')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(248, 250, 248)')
  await expect(page.locator('.app-scanline')).toHaveCSS('background-image', /0\.01/)
}

test('visible text on representative pages meets WCAG AA in light mode', async ({ page }) => {
  await setLightTheme(page)

  for (const route of routes) {
    await page.goto(route)
    await expectLightThemeSettled(page)
    if (route === './') {
      await expect(page.locator('.body.show')).toHaveCSS('opacity', '1')
      await expect(page.locator('.splash')).toHaveCSS('background-color', 'rgb(248, 250, 248)')
      const matrixTheme = await page.locator('.rain').evaluate((canvas) => {
        const style = getComputedStyle(canvas)
        return {
          fade: style.getPropertyValue('--matrix-fade').trim(),
          color: style.getPropertyValue('--matrix-rgb').trim(),
          minOpacity: style.getPropertyValue('--matrix-alpha-min').trim(),
          opacityRange: style.getPropertyValue('--matrix-alpha-range').trim(),
        }
      })
      const fadeColor = matrixTheme.fade
        .match(/rgba\(([^)]+)\)/)?.[1]
        .split(',')
        .map(Number)
      expect(fadeColor?.slice(0, 3)).toEqual([248, 250, 248])
      expect(fadeColor?.[3]).toBeCloseTo(0.14)
      expect(matrixTheme.color).toBe('0, 111, 28')
      expect(Number.parseFloat(matrixTheme.minOpacity)).toBeCloseTo(0.08)
      expect(Number.parseFloat(matrixTheme.opacityRange)).toBeCloseTo(0.08)
      const cornerColors = await page
        .locator('.app-corner')
        .evaluateAll((corners) => corners.map((corner) => getComputedStyle(corner).borderTopColor))
      expect(cornerColors).toEqual(Array(4).fill('rgb(0, 111, 28)'))
    }
    if (route === taskRoute) {
      await page.locator('.hint-toggle').click()
      await page.locator('.sol-toggle').click()
      await expect(page.locator('.hint-panel')).toBeVisible()
      await expect(page.locator('.sol-panel')).toBeVisible()
    }

    const audit = await contrastFailures(page)
    expect(audit, `Contrast failures on ${route}: ${JSON.stringify(audit)}`).toEqual([])
    const boundaries = await boundaryContrastFailures(page)
    expect(boundaries, `Boundary contrast failures on ${route}: ${JSON.stringify(boundaries)}`).toEqual([])
  }
})

test('visible text on representative pages meets WCAG AA in dark mode', async ({ page }) => {
  for (const route of routes) {
    await page.goto(route)
    await expect(page.locator('body')).not.toHaveClass(/light/)

    if (route === './nexus-breach') {
      await page.locator('.brief-toggle').first().click()
      await expect(page.locator('.track-desc.open').first()).toBeVisible()
    }
    if (route === taskRoute) {
      await page.locator('.hint-toggle').click()
      await page.locator('.sol-toggle').click()
      await expect(page.locator('.hint-panel')).toBeVisible()
      await expect(page.locator('.sol-panel')).toBeVisible()
    }

    const audit = await contrastFailures(page)
    expect(audit, `Contrast failures on ${route}: ${JSON.stringify(audit)}`).toEqual([])
    const boundaries = await boundaryContrastFailures(page)
    expect(boundaries, `Boundary contrast failures on ${route}: ${JSON.stringify(boundaries)}`).toEqual([])
  }

  await page.goto(taskRoute)
  await page.locator('button[title="Reset track progress"]').click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  const dialogText = await contrastFailures(page, '.cm-box')
  expect(dialogText, `Contrast failures in dark reset dialog: ${JSON.stringify(dialogText)}`).toEqual([])
  const dialogBoundaries = await boundaryContrastFailures(page, '.cm-box')
  expect(
    dialogBoundaries,
    `Boundary contrast failures in dark reset dialog: ${JSON.stringify(dialogBoundaries)}`,
  ).toEqual([])

  const savedTracks = Object.fromEntries(
    nexus.tracks.map((track) => [
      track.id,
      Object.fromEntries(
        track.tasks.map((task) => [
          task.id,
          {
            solved: true,
            solvedAt: '2026-01-01T00:00:00.000Z',
            clue: task.clue.word,
            assisted: false,
            hintsUsed: 0,
            timeMs: 1000,
            attempts: 1,
          },
        ]),
      ),
    ]),
  )

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript((tracks) => {
    localStorage.setItem('theme_pref_v1', 'dark')
    localStorage.setItem(
      'ghost-user:progress:nexus-breach',
      JSON.stringify({ version: 3, tracks, caseSolved: false, inProgress: { tracks: {} } }),
    )
  }, savedTracks)
  await page.goto('./nexus-breach/final')
  await expect(page.locator('body')).not.toHaveClass(/light/)
  await page.locator('.hint-toggle').click()
  await page.locator('.sol-toggle').click()
  const finaleText = await contrastFailures(page)
  expect(finaleText, `Contrast failures on dark finale: ${JSON.stringify(finaleText)}`).toEqual([])
  const finaleBoundaries = await boundaryContrastFailures(page)
  expect(finaleBoundaries, `Boundary contrast failures on dark finale: ${JSON.stringify(finaleBoundaries)}`).toEqual([])

  await page.getByRole('textbox', { name: 'SQL query' }).fill(nexus.finale.solution)
  await page.getByRole('button', { name: '[ RUN QUERY ]' }).click()
  await expect(page.locator('.fin-results')).toBeVisible()
  await page.locator('.sus-input').fill(String(nexus.finale.check.answer))
  await page.getByRole('button', { name: '[ SUBMIT ]' }).click()
  await expect(page.locator('.vic-box')).toBeVisible()
  const victoryText = await contrastFailures(page, '.vic-box')
  expect(victoryText, `Contrast failures on dark victory screen: ${JSON.stringify(victoryText)}`).toEqual([])
  const victoryBoundaries = await boundaryContrastFailures(page, '.vic-box')
  expect(
    victoryBoundaries,
    `Boundary contrast failures on dark victory screen: ${JSON.stringify(victoryBoundaries)}`,
  ).toEqual([])
})

test('track and assistance indicators are clear in light mode', async ({ page }) => {
  await setLightTheme(page)
  await page.goto('./nexus-breach')
  await expectLightThemeSettled(page)

  const basic = page.locator('.basic-badge').first()
  await expect(basic).toHaveCSS('font-weight', '700')
  await expect(basic).toHaveCSS('border-top-width', '2px')
  await expect(basic).toHaveCSS('border-top-color', 'rgb(0, 111, 28)')
  await expect(basic).toHaveCSS('background-color', 'rgb(230, 243, 232)')

  const intermediate = page.locator('.adv-badge').first()
  await expect(intermediate).toHaveCSS('font-weight', '700')
  await expect(intermediate).toHaveCSS('border-top-color', 'rgb(118, 80, 0)')
  await expect(intermediate).toHaveCSS('background-color', 'rgb(255, 241, 204)')

  await page.addInitScript((pack) => {
    const tracks = Object.fromEntries(
      pack.tracks.map((track) => [
        track.id,
        Object.fromEntries(
          track.tasks.map((task, index) => [
            task.id,
            {
              solved: index === 0,
              solvedAt: index === 0 ? '2026-01-01T00:00:00.000Z' : null,
              clue: task.clue.word,
              assisted: false,
              hintsUsed: 0,
              timeMs: 1000,
              attempts: 1,
            },
          ]),
        ),
      ]),
    )
    localStorage.setItem(
      'ghost-user:progress:nexus-breach',
      JSON.stringify({ version: 3, tracks, caseSolved: false, inProgress: { tracks: {} } }),
    )
  }, nexus)
  await page.goto(acquiredClueRoute)
  await expectLightThemeSettled(page)

  const modeBadge = page.locator('.mode-badge')
  await expect(modeBadge).toHaveCSS('font-weight', '700')
  await expect(modeBadge).toHaveCSS('border-top-width', '2px')
  const acquiredClue = page.locator('.clue-chip:not(.empty)').first()
  await expect(acquiredClue).toBeVisible()
  await expect(acquiredClue).toHaveCSS('border-top-width', '2px')
  await expect(acquiredClue).toHaveCSS('border-top-color', 'rgb(0, 111, 28)')
  await expect(acquiredClue).toHaveCSS('background-color', 'rgb(226, 241, 228)')

  await page.locator('.hint-toggle').click()
  await page.locator('.sol-toggle').click()
  await expect(page.locator('.hint-panel')).toHaveCSS('border-top-width', '2px')
  await expect(page.locator('.hint-panel')).toHaveCSS('border-top-color', 'rgb(138, 98, 0)')
  await expect(page.locator('.hint-panel')).toHaveCSS('background-color', 'rgb(255, 244, 214)')
  await expect(page.locator('.sol-panel')).toHaveCSS('border-top-width', '2px')
  await expect(page.locator('.sol-panel')).toHaveCSS('border-top-color', 'rgb(180, 35, 24)')
  await expect(page.locator('.sol-panel')).toHaveCSS('background-color', 'rgb(253, 232, 232)')
})

test('confirmation dialog text meets WCAG AA in light mode', async ({ page }) => {
  await setLightTheme(page)
  await page.goto(taskRoute)
  await expectLightThemeSettled(page)
  await page.locator('button[title="Reset track progress"]').click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await expect(page.locator('.cm-box')).toHaveCSS('background-color', 'rgb(248, 250, 248)')

  const audit = await contrastFailures(page, '.cm-box')
  expect(audit, `Contrast failures in reset dialog: ${JSON.stringify(audit)}`).toEqual([])
  const boundaries = await boundaryContrastFailures(page, '.cm-box')
  expect(boundaries, `Boundary contrast failures in reset dialog: ${JSON.stringify(boundaries)}`).toEqual([])
})

test('victory text meets WCAG AA in light mode', async ({ page }) => {
  const tracks = Object.fromEntries(
    nexus.tracks.map((track) => [
      track.id,
      Object.fromEntries(
        track.tasks.map((task) => [
          task.id,
          {
            solved: true,
            solvedAt: '2026-01-01T00:00:00.000Z',
            clue: task.clue.word,
            assisted: false,
            hintsUsed: 0,
            timeMs: 1000,
            attempts: 1,
          },
        ]),
      ),
    ]),
  )

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript((savedTracks) => {
    localStorage.setItem('theme_pref_v1', 'light')
    localStorage.setItem(
      'ghost-user:progress:nexus-breach',
      JSON.stringify({ version: 3, tracks: savedTracks, caseSolved: false, inProgress: { tracks: {} } }),
    )
  }, tracks)
  await page.goto('./nexus-breach/final')
  await expectLightThemeSettled(page)
  await page.getByRole('textbox', { name: 'SQL query' }).fill(nexus.finale.solution)
  await page.getByRole('button', { name: '[ RUN QUERY ]' }).click()
  await expect(page.locator('.fin-results')).toBeVisible()
  await page.locator('.sus-input').fill(String(nexus.finale.check.answer))
  await page.getByRole('button', { name: '[ SUBMIT ]' }).click()
  await expect(page.locator('.vic-box')).toBeVisible()

  const audit = await contrastFailures(page, '.vic-box')
  expect(audit, `Contrast failures on victory screen: ${JSON.stringify(audit)}`).toEqual([])
  const boundaries = await boundaryContrastFailures(page, '.vic-box')
  expect(boundaries, `Boundary contrast failures on victory screen: ${JSON.stringify(boundaries)}`).toEqual([])
})
