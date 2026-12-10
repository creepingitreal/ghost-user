import { test, expect } from '@playwright/test'
import { readJson } from './play.js'

test('victory matrix follows prefers-reduced-motion, including preference changes', async ({ page }) => {
  const pack = readJson('packs/nexus-breach/pack.json')
  const tracks = Object.fromEntries(
    pack.tracks.map((track) => [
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
    localStorage.setItem('ghost-user:smart-editor', 'off')
    localStorage.setItem(
      'ghost-user:progress:nexus-breach',
      JSON.stringify({ version: 3, tracks: savedTracks, caseSolved: false, inProgress: { tracks: {} } }),
    )
    window.__matrixFrames = 0
    const fillRect = CanvasRenderingContext2D.prototype.fillRect
    CanvasRenderingContext2D.prototype.fillRect = function (...args) {
      if (this.canvas.classList.contains('matrix')) window.__matrixFrames += 1
      return fillRect.apply(this, args)
    }
  }, tracks)

  await page.goto('./nexus-breach/final')
  await page.getByRole('textbox', { name: 'SQL query' }).fill(pack.finale.solution)
  await page.getByRole('button', { name: '[ RUN QUERY ]' }).click()
  await expect(page.locator('.fin-results')).toBeVisible()
  await page.locator('.sus-input').fill(String(pack.finale.check.answer))
  await page.getByRole('button', { name: '[ SUBMIT ]' }).click()
  await expect(page.locator('.vic-label')).toHaveText(pack.finale.victory.title)

  const matrix = page.locator('canvas.matrix')
  await expect(matrix).not.toHaveClass(/active/)
  expect(await page.evaluate(() => window.__matrixFrames)).toBe(0)

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(matrix).toHaveClass(/active/)
  await expect.poll(() => page.evaluate(() => window.__matrixFrames)).toBeGreaterThan(0)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(matrix).not.toHaveClass(/active/)
  const stoppedAt = await page.evaluate(() => window.__matrixFrames)
  await page.waitForTimeout(100)
  expect(await page.evaluate(() => window.__matrixFrames)).toBe(stoppedAt)
})
