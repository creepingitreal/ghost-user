import { test, expect } from '@playwright/test'

test('reset confirmation traps focus and restores it when dismissed', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'ghost-user:progress:nexus-breach',
      JSON.stringify({
        version: 3,
        tracks: {
          basic: {
            'count-user-columns': {
              solved: true,
              solvedAt: '2026-01-01T00:00:00.000Z',
              clue: '',
              assisted: false,
              hintsUsed: 0,
              timeMs: 1000,
              attempts: 1,
            },
          },
        },
        caseSolved: false,
        inProgress: { tracks: {} },
      }),
    )
  })

  await page.goto('./nexus-breach')
  const trigger = page.getByRole('button', { name: /Start new session/ })
  await trigger.click()

  const dialog = page.getByRole('alertdialog', { name: 'START NEW SESSION?' })
  const cancel = dialog.getByRole('button', { name: '[ CANCEL ]' })
  const confirm = dialog.getByRole('button', { name: '[ START OVER ]' })
  await expect(dialog).toHaveAttribute('aria-modal', 'true')
  await expect(cancel).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(confirm).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(cancel).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()

  await trigger.click()
  await page.locator('.cm-overlay').click({ position: { x: 1, y: 1 } })
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('leave-task prompt keeps focus on Stay and dismisses without losing focus', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ghost-user:smart-editor', 'off'))
  await page.goto('./nexus-breach/basic/count-shell-accounts')
  await page.getByRole('textbox', { name: 'SQL query' }).fill('SELECT 1;')

  const trigger = page.getByRole('button', { name: '◂ Back', exact: true })
  await trigger.click()

  const dialog = page.getByRole('alertdialog', { name: 'LEAVE THIS TASK?' })
  const leave = dialog.getByRole('button', { name: /LEAVE/ })
  const stay = dialog.getByRole('button', { name: /STAY ON THIS PAGE/ })
  await expect(dialog).toHaveAttribute('aria-modal', 'true')
  await expect(stay).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(leave).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(stay).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()

  await trigger.click()
  await page.locator('.hq-overlay').click({ position: { x: 1, y: 1 } })
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('clue evidence is a labelled non-modal disclosure and Escape returns focus', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'ghost-user:progress:nexus-breach',
      JSON.stringify({
        version: 3,
        tracks: {
          advanced: {
            'count-hostile-accounts': {
              solved: true,
              solvedAt: '2026-01-01T00:00:00.000Z',
              clue: 'PERIMETER',
              assisted: false,
              hintsUsed: 0,
              timeMs: 1000,
              attempts: 1,
            },
          },
        },
        caseSolved: false,
        inProgress: { tracks: {} },
      }),
    )
  })

  await page.goto('./nexus-breach/advanced/count-scripted-sessions')
  const trigger = page.getByRole('button', { name: 'Show clue PERIMETER' })
  await trigger.click()

  const popover = page.getByRole('dialog', { name: /PERIMETER/ })
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect(trigger).toHaveAttribute('aria-controls', await popover.getAttribute('id'))
  await expect(popover).not.toHaveAttribute('aria-modal')
  await page.keyboard.press('Escape')
  await expect(popover).toBeHidden()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(trigger).toBeFocused()
})
