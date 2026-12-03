// The case screen on a short laptop window (a 2016 MacBook Pro's browser
// viewport): the page must scroll so the track buttons and the Final Debrief
// note can be reached, and nothing may overlap.
import { test, expect } from '@playwright/test'

test.use({ viewport: { width: 1280, height: 544 } })

test('the case screen scrolls on a short window', async ({ page }) => {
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
