// Loading your own case on the picker: through the CHOOSE FILES button and a
// real drag-and-drop. A valid pack must be checked, added and playable; a
// broken one must be refused with the problems listed.
import { test, expect } from '@playwright/test'
import { readJson, readText, caseCard, playFromHQ } from './play.js'

const template = readJson('templates/pack.json')
const templateSql = readText('templates/database.sql')

const asFile = (name, data) => ({
  name,
  mimeType: name.endsWith('.json') ? 'application/json' : 'text/plain',
  buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)),
})

const chooseFiles = (page, files) => page.locator('.drop-zone input[type="file"]').setInputFiles(files)

// Fires drop on the drop zone with the files in a DataTransfer, as the browser does.
async function dropFiles(page, files) {
  const payload = files.map((f) => ({ name: f.name, type: f.mimeType, text: f.buffer.toString('utf8') }))
  const dataTransfer = await page.evaluateHandle((list) => {
    const dt = new DataTransfer()
    for (const f of list) dt.items.add(new File([f.text], f.name, { type: f.type }))
    return dt
  }, payload)
  await page.locator('.drop-zone').dispatchEvent('drop', { dataTransfer })
}

const errorList = (page) => page.locator('.dz-errors li')

test.beforeEach(async ({ page }) => {
  await page.goto('./')
})

test('a pack chosen with the button is checked, added and playable', async ({ page }) => {
  test.setTimeout(60_000)

  await chooseFiles(page, [asFile('pack.json', template), asFile('database.sql', templateSql)])
  await playFromHQ(page, template)

  await page.goto('./')
  const card = caseCard(page, template.meta.title)
  await expect(card.locator('.case-badge.custom')).toHaveText('CUSTOM · THIS SESSION')
  await expect(card.getByRole('button', { name: '[ CASE CLOSED ]' })).toBeVisible()
})

test('a pack dragged onto the drop zone is loaded', async ({ page }) => {
  await dropFiles(page, [asFile('pack.json', template), asFile('database.sql', templateSql)])
  await expect(page).toHaveURL(new RegExp(`/${template.id}$`))
})

test('a pack without its database file is refused', async ({ page }) => {
  await chooseFiles(page, [asFile('pack.json', template)])

  await expect(errorList(page)).toHaveText([
    `database: pack.json uses "database.sql", but that file wasn't dropped. Drop it together with pack.json, or drop the whole folder.`,
  ])
  await expect(caseCard(page, template.meta.title)).toHaveCount(0)
})

test('a pack whose solution returns no rows is refused', async ({ page }) => {
  const broken = structuredClone(template)
  const [track] = broken.tracks
  track.tasks[0].solution = 'SELECT * FROM suspects WHERE 1 = 0;'

  await dropFiles(page, [asFile('pack.json', broken), asFile('database.sql', templateSql)])

  await expect(page.locator('.dz-errors-title')).toHaveText("✗ This pack can't be loaded (1 problem):")
  await expect(errorList(page)).toHaveText([`tracks › ${track.id} › ${track.tasks[0].id} › solution: returns no rows`])
  await expect(page).toHaveURL(/\/ghost-user\/$/)
  await expect(caseCard(page, template.meta.title)).toHaveCount(0)
})
