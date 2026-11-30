// Plays every shipped case from the picker to the victory screen, the way a
// learner would: run each task's solution, submit its answer, move on.
// Solutions and answers come from each pack.json; packs.test.js checks that
// they agree with the data, so this test covers the app, not the content.
import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const PACKS_DIR = path.resolve(import.meta.dirname, '../public/packs')
const PACK_IDS = ['nexus-breach', 'double-charge']
const readPack = id => JSON.parse(fs.readFileSync(path.join(PACKS_DIR, id, 'pack.json'), 'utf8'))

for (const id of PACK_IDS) {
  const pack = readPack(id)

  test(`plays ${pack.meta.title} from start to finish`, async ({ page }) => {
    test.setTimeout(120_000)

    const card = () => page.locator('.case-card', { has: page.getByRole('heading', { name: pack.meta.title }) })

    await page.goto('./')
    await card().getByRole('button', { name: '[ OPEN CASE ]' }).click()
    await expect(page).toHaveURL(new RegExp(`/${id}$`))

    const [firstTrack] = pack.tracks
    await page.locator(`a[href$="/${id}/${firstTrack.id}/${firstTrack.tasks[0].id}"]`).click()

    for (const [t, track] of pack.tracks.entries()) {
      for (const task of track.tasks) {
        await expect(page).toHaveURL(new RegExp(`/${id}/${track.id}/${task.id}$`))

        await page.locator('textarea').fill(task.solution)
        await page.getByRole('button', { name: '▶ Run Query' }).click()
        await expect(page.locator('.result-panel, .error-panel').first()).toBeVisible()
        await expect(page.locator('.error-panel')).toHaveCount(0)

        await page.locator('.answer-input').fill(String(task.check.answer))
        await page.getByRole('button', { name: '✓ Submit' }).click()

        const solved = page.locator('.feedback-panel.correct')
        await expect(solved.locator('.clue-word')).toHaveText(task.clue.word)
        await expect(solved.locator('.assisted-badge')).toHaveCount(0)
        await solved.getByRole('button').click()
      }

      await expect(page).toHaveURL(new RegExp(`/${id}/final/${track.id}$`))
      await expect(page.getByRole('heading', { name: track.completion.title })).toBeVisible()

      const next = pack.tracks[t + 1]
      await page.getByRole('button', {
        name: next ? `BEGIN ${next.title.toUpperCase()} TRACK` : 'OPEN FINAL DEBRIEF',
      }).click()
    }

    const { finale } = pack
    await expect(page).toHaveURL(new RegExp(`/${id}/final$`))
    await page.locator('textarea.fin-sql').fill(finale.solution)
    await page.getByRole('button', { name: '[ RUN QUERY ]' }).click()
    await expect(page.locator('.fin-results')).toBeVisible()
    await expect(page.locator('.fin-error')).toHaveCount(0)

    await page.locator('.sus-input').fill(String(finale.check.answer))
    await page.getByRole('button', { name: '[ SUBMIT ]' }).click()

    await expect(page.locator('.vic-label')).toHaveText(finale.victory.title)
    await expect(page.locator('.vic-assisted')).toHaveCount(0)

    // Progress is saved: the picker now shows the case as closed
    await page.goto('./')
    await expect(card().getByRole('button', { name: '[ CASE CLOSED ]' })).toBeVisible()
  })
}
