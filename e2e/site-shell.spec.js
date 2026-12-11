import { test, expect } from '@playwright/test'
import { readJson } from './play.js'

const nexus = readJson('packs/nexus-breach/pack.json')

const menuPages = [
  { route: 'about', label: 'ABOUT' },
  { route: 'guide', label: 'GUIDE' },
  { route: 'how-to-play', label: 'HOW TO PLAY' },
]

for (const { route, label } of menuPages) {
  test(`${label} labels its page and Back returns to the page it was opened from`, async ({ page }) => {
    await page.goto('./nexus-breach')
    await page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: label, exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/${route}$`))
    const top = page.locator('.page-bar')
    await expect(top.locator('.page-bar-eyebrow')).toHaveText(`// ${label}`)
    await top.getByRole('link', { name: '◂ Back', exact: true }).click()
    await expect(page).toHaveURL(/\/nexus-breach$/)
  })

  test(`${label} opened directly goes Back to the case picker`, async ({ page }) => {
    await page.goto(`./${route}`)
    await page.locator('.page-bar').getByRole('link', { name: '◂ Back', exact: true }).click()
    await expect(page).toHaveURL(/\/ghost-user\/$/)
  })
}

test('moving between menu pages does not trap Back in a loop', async ({ page }) => {
  await page.goto('./nexus-breach/basic/count-user-columns')
  const menu = page.getByRole('navigation', { name: 'Site' })
  for (const { label } of menuPages) await menu.getByRole('link', { name: label, exact: true }).click()
  await page.locator('.page-bar').getByRole('link', { name: '◂ Back', exact: true }).click()
  await expect(page).toHaveURL(/\/nexus-breach\/basic\/count-user-columns$/)
})

for (const width of [350, 1200]) {
  test(`every page with a Back shares one bar, so Back lines up at ${width}px`, async ({ page }) => {
    await seedCompletedTracks(page)
    await page.setViewportSize({ width, height: 900 })
    const backBox = async (path, readySelector) => {
      await page.goto(path)
      await page.locator(readySelector).waitFor({ state: 'visible' })
      await page.evaluate(() => document.fonts.ready)
      return page.locator('.page-bar .back-link').boundingBox()
    }
    const about = await backBox('./about', '.info-page')
    for (const { path, readySelector } of [
      { path: './nexus-breach', readySelector: '.home-inner' },
      { path: './nexus-breach/basic/count-user-columns', readySelector: '.task-counter' },
      { path: './nexus-breach/final', readySelector: '.final' },
    ]) {
      const box = await backBox(path, readySelector)
      expect(Math.abs(box.x - about.x), path).toBeLessThan(1)
      expect(Math.abs(box.y - about.y), path).toBeLessThan(1)
    }
  })
}

test('each Back returns to its parent page', async ({ page }) => {
  await seedCompletedTracks(page)
  await page.goto('./nexus-breach/basic/count-user-columns')
  await page.locator('.page-bar').getByRole('button', { name: '◂ Back', exact: true }).click()
  await expect(page).toHaveURL(/\/nexus-breach$/)

  await page.goto('./nexus-breach/final')
  await page.locator('.page-bar').getByRole('link', { name: '◂ Back', exact: true }).click()
  await expect(page).toHaveURL(/\/nexus-breach$/)

  await page.locator('.page-bar').getByRole('link', { name: '◂ Back', exact: true }).click()
  await expect(page).toHaveURL(/\/ghost-user\/$/)
})

async function seedCompletedTracks(page) {
  await page.addInitScript((pack) => {
    const tracks = Object.fromEntries(
      pack.tracks.map((track) => [
        track.id,
        Object.fromEntries(
          track.tasks.map((task) => [
            task.id,
            { solved: true, solvedAt: '2026-01-01T00:00:00Z', clue: '', assisted: false },
          ]),
        ),
      ]),
    )
    localStorage.setItem('ghost-user:progress:nexus-breach', JSON.stringify({ version: 3, tracks }))
  }, nexus)
}

test('regular pages share a centered header and a viewport scanline overlay', async ({ page }) => {
  await seedCompletedTracks(page)
  for (const route of [
    './',
    './about',
    './guide',
    './how-to-play',
    './nexus-breach',
    './nexus-breach/basic/count-user-columns',
    './nexus-breach/final/basic',
    './nexus-breach/final',
    './not/a/real/page',
  ]) {
    await page.goto(route)
    const header = page.locator('.app-header')
    await expect(header).toBeVisible()
    await expect(page.getByRole('banner')).toHaveCount(1)
    await expect(page.locator('.app-logo, .ascii')).toHaveCount(1)
    await expect(header.getByRole('link', { name: 'Ghost User — case picker' })).toBeVisible()
    await expect(header.getByRole('navigation', { name: 'Site' })).toBeVisible()
    const box = await header.boundingBox()
    const availableWidth = await page.evaluate(() => document.documentElement.clientWidth)
    expect(Math.abs(box.x + box.width / 2 - availableWidth / 2)).toBeLessThanOrEqual(1)

    const overlay = page.locator('.app-scanline')
    await expect(overlay).toHaveCount(1)
    await expect(overlay).toHaveCSS('position', 'fixed')
    await expect(overlay).toHaveCSS('pointer-events', 'none')
    await expect(overlay).toHaveCSS('z-index', '100')
    await expect(overlay).toHaveCSS('background-image', /repeating-linear-gradient/)

    const corners = page.locator('.app-corners')
    await expect(corners).toHaveCount(1)
    await expect(corners.locator('.app-corner')).toHaveCount(4)
  }
})

test('theme switch is available in the shared header and persists across routes', async ({ page }) => {
  await page.setViewportSize({ width: 350, height: 875 })
  await page.goto('./nexus-breach')

  const header = page.locator('.app-header')
  const themeToggle = header.getByRole('button', { name: 'Switch to light theme' })
  await expect(themeToggle).toBeVisible()
  await expect(themeToggle).toHaveAttribute('aria-pressed', 'false')
  await themeToggle.click()
  await expect(page.locator('body')).toHaveClass(/light/)
  await expect(header.getByRole('button', { name: 'Switch to dark theme' })).toHaveAttribute('aria-pressed', 'true')

  await page.goto('./nexus-breach/basic/count-user-columns')
  await expect(page.locator('body')).toHaveClass(/light/)
  await expect(page.locator('.task-nav-right').getByRole('button', { name: /theme/i })).toHaveCount(0)
  await page.reload()
  await expect(page.locator('body')).toHaveClass(/light/)

  const dimensions = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }))
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport)
})

test('only the victory splash hides the header and keeps the scanline', async ({ page }) => {
  await page.setViewportSize({ width: 350, height: 875 })
  await seedCompletedTracks(page)
  await page.goto(`./nexus-breach/final/${nexus.tracks.at(-1).id}`)
  const header = page.locator('.app-header')
  await expect(header).toBeVisible()
  await page.getByRole('button', { name: /OPEN FINAL DEBRIEF/ }).click()
  await expect(header).toBeVisible()

  await page.getByLabel('Smart SQL editor').uncheck()
  const solution = page.getByRole('button', { name: /Show Solution/ })
  await solution.click()
  await expect(page.getByRole('button', { name: /Hide Solution/ })).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('.sol-warn')).toContainText('the case will be marked assisted')
  await page.getByRole('button', { name: '↑ Insert into editor' }).click()
  await expect(page.locator('textarea.fin-sql')).toHaveValue(nexus.finale.solution)

  await page.locator('.sus-input').fill(String(nexus.finale.check.answer))
  await page.getByRole('button', { name: '[ SUBMIT ]', exact: true }).click()
  await page.getByRole('button', { name: '[ CONTINUE ]', exact: true }).click()
  await expect(page.locator('.vic-label')).toBeInViewport()
  await expect(page.locator('.vic-assisted')).toBeVisible()
  await expect(header).toBeHidden()
  await expect(page.getByRole('banner')).toHaveCount(0)
  await expect(page.locator('.app-scanline')).toBeVisible()
  await expect(page.locator('.app-corners .app-corner')).toHaveCount(4)
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)

  await page.goBack()
  await expect(page.getByRole('heading', { name: nexus.tracks.at(-1).completion.title })).toBeVisible()
  await expect(header).toBeVisible()
})

for (const width of [320, 350, 390, 768]) {
  test(`About, Guide and How to play fit a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 875 })
    for (const route of [
      './about',
      './how-to-play',
      './guide',
      './guide/tips',
      './guide/templates',
      './guide/example',
    ]) {
      await page.goto(route)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      if (route.includes('guide')) {
        await expect(page.locator('.guide-layout')).toBeVisible()
        if (route.endsWith('templates') || route.endsWith('example')) {
          await expect(page.locator('.file-tabs').first()).toBeVisible()
          const sqlFile = page.locator('.file-tabs').first().getByRole('button', { name: 'database.sql' })
          await sqlFile.click()
          await expect(sqlFile).toHaveAttribute('aria-pressed', 'true')
          await expect(page.getByRole('button', { name: 'copy', exact: true }).first()).toBeVisible()
        }
      }
      await page.evaluate(() => document.fonts.ready)
      for (const light of [false, true]) {
        await page.evaluate((on) => document.documentElement.classList.toggle('light', on), light)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      }
      await page.evaluate(() => scrollTo(0, 0))
      const menu = page.getByRole('navigation', { name: 'Site' })
      for (const name of ['ABOUT', 'GUIDE', 'HOW TO PLAY']) {
        await expect(menu.getByRole('link', { name, exact: true })).toBeInViewport()
      }
      const brand = await page.locator('.app-brand').boundingBox()
      const nav = await menu.boundingBox()
      expect(brand.x + brand.width).toBeLessThanOrEqual(nav.x)
    }
  })
}
