// Plays every shipped case from the picker to the victory screen.
// Solutions and answers come from each pack.json; packs.test.js checks that
// they agree with the data, so this test covers the app, not the content.
import { test, expect } from '@playwright/test'
import { readJson, caseCard, playFromHQ } from './play.js'

for (const id of ['nexus-breach', 'double-charge']) {
  const pack = readJson(`packs/${id}/pack.json`)

  test(`plays ${pack.meta.title} from start to finish`, async ({ page }) => {
    test.setTimeout(120_000)

    await page.goto('./')
    await caseCard(page, pack.meta.title).getByRole('button', { name: '[ OPEN CASE ]' }).click()
    await playFromHQ(page, pack)

    // Progress is saved: the picker now shows the case as closed
    await page.goto('./')
    await expect(caseCard(page, pack.meta.title).getByRole('button', { name: '[ CASE CLOSED ]' })).toBeVisible()
  })
}
