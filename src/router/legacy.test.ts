import { describe, it, expect } from 'vitest'
import { legacyHashRedirect } from './legacy'

const tracks: Record<string, { tasks: { id: string }[] }> = {
  basic: { tasks: [{ id: 'count-user-columns' }, { id: 'count-shell-accounts' }] },
}
const find = (id: string) => tracks[id] ?? null

describe('legacyHashRedirect', () => {
  it.each([
    ['#/h-q', { name: 'home', params: { pack: 'nexus-breach' } }],
    ['#/basic/2', { name: 'task', params: { pack: 'nexus-breach', track: 'basic', task: 'count-shell-accounts' } }],
    ['#/final', { name: 'final', params: { pack: 'nexus-breach' } }],
    ['#/final/basic', { name: 'final', params: { pack: 'nexus-breach', track: 'basic' } }],
    ['#/basic/9', { name: 'home', params: { pack: 'nexus-breach' } }],
    ['#/', { name: 'splash', hash: '' }],
  ])('%s', (hash, expected) => {
    expect(legacyHashRedirect(hash, find)).toEqual(expected)
  })

  it('ignores ordinary hashes', () => {
    expect(legacyHashRedirect('#section', find)).toBeNull()
  })
})
