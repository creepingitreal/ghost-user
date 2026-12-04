// Layouts on laptop screens. The case screen on a short window (a 2016
// MacBook Pro's browser viewport) must scroll so the track buttons and the
// Final Debrief note can be reached, with nothing overlapping. The case
// picker must show its cases side by side and fit, centred below its top bar,
// on a 720px screen.
import { test, expect } from '@playwright/test'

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
      const header = document.querySelector('.splash-top').getBoundingClientRect().bottom
      const bottom = document.querySelector('.picker').getBoundingClientRect().bottom
      const splash = document.querySelector('.splash')
      return { above: top - header, below: innerHeight - bottom, overflow: splash.scrollHeight - splash.clientHeight }
    })
    expect(content.overflow).toBe(0)
    expect(Math.abs(content.above - content.below)).toBeLessThanOrEqual(2)
  })
})
