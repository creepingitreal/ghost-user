import { beforeEach, describe, expect, it } from 'vitest'
import type { RouteLocationNormalized } from 'vue-router'
import { isMenuRoute, menuReturn, rememberPage, resetMenuReturn } from './menuReturn'

const visit = (name: string, fullPath: string) => rememberPage({ name, fullPath } as RouteLocationNormalized)

describe('menuReturn', () => {
  beforeEach(resetMenuReturn)

  it('falls back to the case picker when a menu page is opened directly', () => {
    expect(menuReturn()).toEqual({ name: 'splash' })
  })

  it('returns to the last page outside the menu, skipping other menu pages', () => {
    visit('task', '/nexus-breach/basic/count-shell-accounts')
    visit('about', '/about')
    visit('guide-tips', '/guide/tips/joins')
    visit('how-to-play', '/how-to-play')
    expect(menuReturn()).toBe('/nexus-breach/basic/count-shell-accounts')
  })

  it('ignores the not-found page', () => {
    visit('home', '/nexus-breach')
    visit('not-found', '/nope')
    expect(menuReturn()).toBe('/nexus-breach')
  })

  it('knows which routes are menu pages', () => {
    expect(['about', 'guide', 'guide-example', 'how-to-play'].every(isMenuRoute)).toBe(true)
    expect(isMenuRoute('home')).toBe(false)
  })
})
