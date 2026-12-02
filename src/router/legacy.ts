// Links from before clean URLs looked like /ghost-user/#/basic/1 or #/h-q.
// Map them to the new routes; they always belonged to the nexus-breach pack.
export const LEGACY_PACK = 'nexus-breach'

import type { RouteLocationRaw } from 'vue-router'

/** @param hash  e.g. "#/basic/3" */
export function legacyHashRedirect(
  hash: string,
  findTrack: (trackId: string) => { tasks: { id: string }[] } | null,
): RouteLocationRaw | null {
  const m = hash.match(/^#\/(.*)$/)
  if (!m) return null
  const parts = m[1].split('/').filter(Boolean)
  const pack = LEGACY_PACK
  if (parts[0] === 'h-q') return { name: 'home', params: { pack } }
  if (parts[0] === 'final') {
    return { name: 'final', params: parts[1] ? { pack, track: parts[1] } : { pack } }
  }
  if (parts.length === 2 && /^\d+$/.test(parts[1])) {
    const slug = findTrack(parts[0])?.tasks[Number(parts[1]) - 1]?.id
    return slug ? { name: 'task', params: { pack, track: parts[0], task: slug } } : { name: 'home', params: { pack } }
  }
  return { name: 'splash', hash: '' }
}
