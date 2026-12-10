// Layouts on laptop screens. The case screen on a short window (a 2016
// MacBook Pro's browser viewport) must scroll so the track buttons and the
// Final Debrief note can be reached, with nothing overlapping. The case
// picker must show its cases side by side and fit, centred below its top bar,
// on a 720px screen.
import { test, expect } from '@playwright/test'

test('pages that fit below the shared header do not scroll on a tall desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1100 })
  for (const route of ['./', './nexus-breach', './not/a/real/page']) {
    await page.goto(route)
    if (route === './') await expect(page.locator('.body')).toHaveCSS('transform', 'none')
    else await expect(page.locator('.page-content > *')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
      await page.evaluate(() => innerHeight),
    )
    await page.mouse.move(640, 300)
    await page.mouse.wheel(0, 2000)
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  }
})

test.describe('the case screen on a 1280x544 window', () => {
  test.use({ viewport: { width: 1280, height: 544 } })

  test('scrolls to every track button and the footer', async ({ page }) => {
    await page.goto('./nexus-breach')
    const footer = page.locator('.home-footer')
    await expect(footer).toBeVisible()

    // Scroll the way a user would (mouse wheel), not with scrollIntoView, which also moves clipped containers.
    await page.mouse.move(640, 300)
    await page.mouse.wheel(0, 2000)

    await expect(footer).toBeInViewport({ ratio: 1 })
    for (const button of await page.locator('.track-btn').all()) await expect(button).toBeInViewport({ ratio: 1 })

    const footerTop = (await footer.boundingBox()).y
    for (const card of await page.locator('.track-card').all()) {
      const box = await card.boundingBox()
      expect(box.y + box.height).toBeLessThanOrEqual(footerTop)
    }
  })
})

test.describe('the case picker on a 1280x720 laptop', () => {
  test.use({ viewport: { width: 1280, height: 720 } })

  test('shows the cases side by side, centred, without scrolling', async ({ page }) => {
    await page.goto('./')
    // Measure after the fonts load and the fade-in slide has finished.
    await expect(page.locator('.body')).toHaveCSS('opacity', '1')
    await page.evaluate(() => document.fonts.ready)
    const cards = page.locator('.case-card')
    await expect(cards).toHaveCount(2)
    const [a, b] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()]
    expect(b.y).toBe(a.y)
    expect(b.x).toBeGreaterThan(a.x + a.width)

    const content = await page.evaluate(() => {
      // The cases are centred in the space below the top bar
      const top = document.querySelector('.picker').getBoundingClientRect().top
      const header = document.querySelector('.app-header').getBoundingClientRect().bottom
      const bottom = document.querySelector('.picker').getBoundingClientRect().bottom
      return {
        above: top - header,
        below: innerHeight - bottom,
        overflow: document.documentElement.scrollHeight - innerHeight,
      }
    })
    expect(content.overflow).toBe(0)
    expect(Math.abs(content.above - content.below)).toBeLessThanOrEqual(2)
  })
})

test('the mobile task fills its briefing header and stacks equal-width editor actions', async ({ page }) => {
  await page.setViewportSize({ width: 350, height: 875 })
  await page.goto('./nexus-breach/basic/count-user-columns')

  const panel = page.locator('.story-panel')
  const briefing = panel.getByRole('button', { name: /Mission Briefing/ })
  await briefing.click()
  await expect(briefing).toHaveAttribute('aria-expanded', 'false')
  const innerWidth = await panel.evaluate((el) => el.clientWidth)
  expect((await briefing.boundingBox()).width).toBeCloseTo(innerWidth, 0)

  const actions = page.locator('.editor-actions')
  const clear = await actions.getByRole('button', { name: /Clear/ }).boundingBox()
  const run = await actions.getByRole('button', { name: /Run Query/ }).boundingBox()
  expect(clear.x).toBeCloseTo(run.x)
  expect(clear.width).toBeCloseTo(run.width)
  expect(clear.y + clear.height).toBeLessThan(run.y)
})
