import data from './minimal-pack.json'
import type { Pack } from '../types'

/** The smallest valid pack: one track with one task, inline SQL, and a finale. */
export const minimal = data as Pack

/** A fresh, editable copy of the minimal pack. */
export const minimalPack = (): Pack => structuredClone(minimal)

/**
 * Tests build deliberately broken packs (missing fields, wrong types) that the
 * Pack type rightly forbids, so they edit them through this loose type.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BrokenPack = any
