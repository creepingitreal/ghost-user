// Shared steps for playing a case like a learner: run each task's solution,
// submit its answer, follow the track screens, then solve the finale.
import { expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

export const PUBLIC_DIR = path.resolve(import.meta.dirname, '../public')
export const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, rel), 'utf8'))
export const readText = (rel) => fs.readFileSync(path.join(PUBLIC_DIR, rel), 'utf8')

/** The picker card for a case, found by its title. */
export const caseCard = (page, title) => page.locator('.case-card', { has: page.getByRole('heading', { name: title }) })

/** Type a query into whichever editor is showing: the smart editor or the plain box. */
async function fillSql(page, sql, smart) {
  if (!smart) return page.locator('textarea:visible').fill(sql)
  const editor = page.locator('.cm-content')
  await editor.fill(sql)
  await editor.press('Escape') // close any suggestions
}

/** Play every track and the finale, starting on the case's HQ; ends on the victory screen. */
export async function playFromHQ(page, pack) {
  const { id } = pack
  await expect(page).toHaveURL(new RegExp(`/${id}$`))
  const smart = await page.getByLabel('Smart SQL editor').isChecked()

  const [firstTrack] = pack.tracks
  await page.locator(`a[href$="/${id}/${firstTrack.id}/${firstTrack.tasks[0].id}"]`).click()

  for (const [t, track] of pack.tracks.entries()) {
    for (const task of track.tasks) {
      await expect(page).toHaveURL(new RegExp(`/${id}/${track.id}/${task.id}$`))

      await fillSql(page, task.solution, smart)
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
    // Every task solved first time with no hints: one attempt each
    const summary = page.getByRole('region', { name: `YOUR RESULTS — ${track.title.toUpperCase()}` })
    await expect(summary.locator('tbody tr')).toHaveCount(track.tasks.length)
    await expect(summary.locator('tfoot td')).toHaveText([/^\d+:\d\d$/, String(track.tasks.length), '0', '0'])

    const next = pack.tracks[t + 1]
    await page
      .getByRole('button', {
        name: next ? `BEGIN ${next.title.toUpperCase()} TRACK` : 'OPEN FINAL DEBRIEF',
      })
      .click()
  }

  const { finale } = pack
  await expect(page).toHaveURL(new RegExp(`/${id}/final$`))
  await fillSql(page, finale.solution, smart)
  await page.getByRole('button', { name: '[ RUN QUERY ]' }).click()
  await expect(page.locator('.fin-results')).toBeVisible()
  await expect(page.locator('.fin-error')).toHaveCount(0)

  await page.locator('.sus-input').fill(String(finale.check.answer))
  await page.getByRole('button', { name: '[ SUBMIT ]' }).click()

  await expect(page.locator('.vic-label')).toHaveText(finale.victory.title)
  await expect(page.locator('.vic-assisted')).toHaveCount(0)
  const tasks = pack.tracks.reduce((n, t) => n + t.tasks.length, 0)
  const summary = page.getByRole('region', { name: 'YOUR RESULTS — WHOLE CASE' })
  await expect(summary.locator('tbody tr')).toHaveCount(pack.tracks.length + 1)
  await expect(summary.locator('tfoot td')).toHaveText([`${tasks}/${tasks}`, /^\d+:\d\d$/, String(tasks + 1), '0', '0'])
}
