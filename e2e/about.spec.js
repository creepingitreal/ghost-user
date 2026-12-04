// The About page: found from the case picker's top bar, and its How to play
// section linked from the case screen, with Back returning to the case.
import { test, expect } from '@playwright/test'

test('the case picker links to the About page', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'ABOUT' }).click()

  await expect(page).toHaveURL(/\/about$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About Ghost User')
  for (const section of ['What it is', "Who it's for", 'How to play', 'Privacy', 'Limitations', 'Credits']) {
    await expect(page.getByRole('heading', { level: 2, name: section })).toBeVisible()
  }
  await expect(page.getByRole('link', { name: '◂ Back' })).toBeVisible()
})

test('the case screen links to How to play, and Back returns to the case', async ({ page }) => {
  await page.goto('./nexus-breach')
  await page.getByRole('link', { name: '? How to play' }).click()

  await expect(page).toHaveURL(/\/about#how-to-play$/)
  // Scrolled to the section: its heading is at the top of the window, not just somewhere on screen
  const heading = page.getByRole('heading', { level: 2, name: 'How to play' })
  await expect.poll(async () => (await heading.boundingBox()).y).toBeLessThan(60)

  await page.getByRole('link', { name: '◂ Back', exact: true }).click()
  await expect(page).toHaveURL(/\/nexus-breach$/)
})
