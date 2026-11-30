// Why the last navigation ended on the "not found" screen. Set by the router
// guard just before it shows NotFoundView; empty for a plain unknown path.
import { reactive } from 'vue'

export const notFound = reactive({ kind: null, pack: null, track: null, task: null })

export function setNotFound(details) {
    Object.assign(notFound, { kind: null, pack: null, track: null, task: null }, details)
}

/** Show the not-found screen while keeping the address the player typed. */
export function notFoundRoute(to, details) {
    setNotFound(details)
    return {
        name: 'not-found',
        params: { pathMatch: to.path.slice(1).split('/') },
        query: to.query,
        hash: to.hash,
    }
}
