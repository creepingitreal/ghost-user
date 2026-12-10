// The schema panel: every table and column of the case, with likely joins,
// and clicking a name adds it to the query at the cursor (smart editor and plain box).
import { test, expect } from '@playwright/test'

test('lists the case’s tables and inserts names at the cursor', async ({ page }) => {
  await page.goto('./nexus-breach/basic/count-user-columns')
  await page.getByRole('button', { name: /Show Database Schema/ }).click()

  const sessions = page.getByRole('region', { name: 'Table sessions' })
  await expect(sessions.locator('.schema-col', { hasText: 'user_id' })).toContainText('→ users.id')
  await expect(sessions.locator('.schema-col', { hasText: 'ip_address' })).not.toContainText('→')
  await expect(page.getByRole('region', { name: 'Table users' }).locator('.schema-col').first()).toContainText('PK')

  // Smart editor: names go in at the cursor, spaced from the word before
  const editor = page.locator('.cm-content')
  await editor.click()
  await page.keyboard.type('SELECT  FROM')
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft')
  await page.getByRole('button', { name: 'username', exact: true }).click()
  await page.keyboard.press('End')
  await page.getByRole('button', { name: 'users', exact: true }).click()
  await expect(editor).toHaveText('SELECT username FROM users')
  await expect(editor).toBeFocused()

  // Plain box: the same
  await page.getByLabel('Smart SQL editor').uncheck()
  const box = page.locator('textarea.sql-editor')
  await box.fill('SELECT COUNT(*) FROM')
  await page.getByRole('button', { name: 'sessions', exact: true }).click()
  await expect(box).toHaveValue('SELECT COUNT(*) FROM sessions')
  await expect(box).toBeFocused()
})
