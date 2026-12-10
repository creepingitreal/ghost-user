// The smart SQL editor: suggestions from the case's own tables and columns,
// Ctrl+Enter to run, and switching to the plain text box (kept after a reload).
import { test, expect } from '@playwright/test'

test('suggests the case’s tables and columns, runs with Ctrl+Enter, and can be switched off', async ({ page }) => {
  await page.goto('./nexus-breach/basic/count-user-columns')
  const editor = page.locator('.cm-content')
  await editor.click()

  // Suggestions can't be accepted in the first moment after they appear
  const accept = async () => {
    await page.waitForTimeout(150)
    await page.keyboard.press('Tab')
  }

  await page.keyboard.type('SELECT * FROM us')
  const suggestions = page.locator('.cm-tooltip-autocomplete li')
  await expect(suggestions.first()).toHaveText('users')
  await accept()

  await page.keyboard.type(' WHERE usern')
  await expect(suggestions.first()).toContainText('username')
  await accept()
  await expect(editor).toHaveText('SELECT * FROM users WHERE username')

  // With no suggestions open, Tab moves on rather than trapping the keyboard in the editor
  await page.keyboard.press('Escape')
  await page.keyboard.press('Tab')
  await expect(editor).not.toBeFocused()
  await editor.click()

  await page.keyboard.press('Control+Enter')
  await expect(page.locator('.result-panel')).toBeVisible()

  // Switching off keeps the query, in a plain text box, and the choice is remembered
  await page.getByLabel('Smart SQL editor').uncheck()
  await expect(page.locator('textarea.sql-editor')).toHaveValue('SELECT * FROM users WHERE username')
  await expect(page.locator('.cm-editor')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('textarea.sql-editor')).toBeVisible()
  await expect(page.getByLabel('Smart SQL editor')).not.toBeChecked()
})
