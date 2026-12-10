// Keyboard-only paths through the task screen: disclosure buttons and progress options.
import { test, expect } from '@playwright/test'

test('briefing and solved-task options work with native keyboard input', async ({ page }) => {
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

  await page.goto('./nexus-breach/basic/count-shell-accounts')

  const backToHQ = page.getByRole('button', { name: /Return to The Nexus Breach/ })
  await backToHQ.focus()
  await page.keyboard.press('Tab')
  const focused = page.locator(':focus')
  await expect(focused).toBeVisible()
  expect(await focused.evaluate((el) => el.matches(':focus-visible'))).toBe(true)
  expect(await focused.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none')

  const briefing = page.getByRole('button', { name: /Mission Briefing — Task 2/ })
  await briefing.focus()
  await page.keyboard.press('Space')
  await expect(briefing).toHaveAttribute('aria-expanded', 'false')
  await page.keyboard.press('Enter')
  await expect(briefing).toHaveAttribute('aria-expanded', 'true')

  const solvedTask = page.getByRole('button', { name: 'Task 1, solved' })
  await solvedTask.focus()
  await page.keyboard.press('Enter')

  const options = page.getByRole('group', { name: 'Task 1 options' })
  await expect(options).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(options).toBeHidden()
  await expect(solvedTask).toBeFocused()

  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  const viewTask = page.getByRole('button', { name: '▶ View task' })
  await expect(viewTask).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/count-user-columns/)
})

test('case links and guide file selectors work with the keyboard', async ({ page }) => {
  await page.goto('./')
  const about = page.getByRole('link', { name: 'ABOUT' })
  await about.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/about$/)

  await page.goto('./guide/example')
  const files = page.locator('.file-tabs').first().getByRole('button')
  await expect(files.nth(1)).toBeVisible()
  await files.nth(1).focus()
  await page.keyboard.press('Space')
  await expect(files.nth(1)).toHaveAttribute('aria-pressed', 'true')
})
