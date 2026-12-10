// Plays every shipped case from the picker to the victory screen.
// Solutions and answers come from each pack.json; packs.test.js checks that
// they agree with the data, so this test covers the app, not the content.
import { test, expect } from '@playwright/test'
import { readJson, caseCard, playFromHQ } from './play.js'

// One case with the smart editor (on by default), one with the plain text box
for (const [id, smart] of [
  ['nexus-breach', true],
  ['double-charge', false],
]) {
  const pack = readJson(`packs/${id}/pack.json`)

  test(`plays ${pack.meta.title} from start to finish (${smart ? 'smart editor' : 'plain text box'})`, async ({
    page,
  }) => {
    test.setTimeout(120_000)

    await page.goto('./')
    await caseCard(page, pack.meta.title).getByRole('button', { name: '[ OPEN CASE ]' }).click()
    if (!smart) await page.getByLabel('Smart SQL editor').uncheck()
    await playFromHQ(page, pack)

    // Progress is saved: the picker now shows the case as closed
    await page.goto('./')
    await expect(caseCard(page, pack.meta.title).getByRole('button', { name: '[ CASE CLOSED ]' })).toBeVisible()
  })
}
