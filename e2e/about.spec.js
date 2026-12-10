import { test, expect } from '@playwright/test'

test('the case picker links to the About page', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'ABOUT', exact: true }).click()

  await expect(page).toHaveURL(/\/about$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About Ghost User')
  for (const section of ['What it is', "Who it's for", 'Privacy', 'Limitations', 'Credits']) {
    await expect(page.getByRole('heading', { level: 2, name: section })).toBeVisible()
  }
  await expect(page.getByRole('heading', { name: 'How to play', exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: '◂ Back', exact: true })).toBeVisible()
})

test('How to play is reached from the shared menu and Back returns to the cases', async ({ page }) => {
  await page.goto('./nexus-breach')
  await expect(page.locator('.page-bar').getByRole('link')).toHaveText(['◂ Back'])
  const help = page.getByRole('link', { name: /how to play/i })
  await expect(help).toHaveCount(1)
  await help.click()

  await expect(page).toHaveURL(/\/how-to-play$/)
  await expect(page.getByRole('heading', { level: 1, name: 'How to play' })).toBeInViewport()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(5)

  await page.getByRole('link', { name: '◂ Back', exact: true }).click()
  await expect(page).toHaveURL(/\/ghost-user\/$/)
})

test('the old About anchor redirects to How to play', async ({ page }) => {
  await page.goto('./about#how-to-play')
  await expect(page).toHaveURL(/\/how-to-play$/)
  await expect(page.getByRole('link', { name: '◂ Back', exact: true })).toBeVisible()
})
