// Why the last navigation ended on the "not found" screen. Set by the router
// guard just before it shows NotFoundView; empty for a plain unknown path.
import { reactive } from 'vue'
import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router'

export interface NotFoundDetails {
  kind: 'pack' | 'track' | 'task' | null
  pack: string | null
  track: string | null
  task: string | null
}

export const notFound = reactive<NotFoundDetails>({ kind: null, pack: null, track: null, task: null })

export function setNotFound(details: Partial<NotFoundDetails>) {
  Object.assign(notFound, { kind: null, pack: null, track: null, task: null }, details)
}

/** Show the not-found screen while keeping the address the player typed. */
export function notFoundRoute(
  to: Pick<RouteLocationNormalized, 'path' | 'query' | 'hash'>,
  details: Partial<NotFoundDetails>,
): RouteLocationRaw {
  setNotFound(details)
  return {
    name: 'not-found',
    params: { pathMatch: to.path.slice(1).split('/') },
    query: to.query,
    hash: to.hash,
  }
}
