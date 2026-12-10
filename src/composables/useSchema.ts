// The active case's tables and columns, for the schema panel and the smart editor's suggestions.
// Read once per pack from the database itself (SHOW TABLES, then DESCRIBE each).
import { computed, ref, watch, type ComputedRef, type Ref } from 'vue'
import { useDb } from './useDb'
import { usePackStore } from '../stores/packStore'
import type { Pack } from '../packs/types'

export interface SchemaColumn {
  name: string
  type: string
  primary: boolean
  /** `table.column` this column most likely points at, guessed from its name */
  references?: string
}
export interface SchemaTable {
  name: string
  columns: SchemaColumn[]
}
export type Schema = Record<string, string[]>

type Exec = (sql: string) => Promise<{ values: unknown[][] }[]>

let cached: { pack: Pack; tables: Promise<SchemaTable[]> } | null = null

/**
 * Links only from the `x_id` naming habit (`user_id` → `users.id`), when that table exists.
 * Other matches (IP addresses, platforms…) are left for the player to find.
 */
export function inferLinks(tables: SchemaTable[]): SchemaTable[] {
  const byName = new Map(tables.map((t) => [t.name.toLowerCase(), t]))
  const target = (base: string) =>
    [base, `${base}s`, `${base}es`, base.replace(/y$/, 'ies')].map((n) => byName.get(n)).find(Boolean)
  return tables.map((t) => ({
    ...t,
    columns: t.columns.map(({ references: _, ...c }) => {
      const m = c.name.toLowerCase().match(/^(\w+)_id$/)
      const other = m && target(m[1])
      const key =
        other &&
        (other.columns.find((k) => k.primary && k.name.toLowerCase() === 'id') ?? other.columns.find((k) => k.primary))
      return other && key && other !== t ? { ...c, references: `${other.name}.${key.name}` } : c
    }),
  }))
}

async function readTables(exec: Exec): Promise<SchemaTable[]> {
  const names = ((await exec('SHOW TABLES'))[0]?.values ?? []).map((r) => String(r[0]))
  const tables = await Promise.all(
    names.map(async (name) => ({
      name,
      // DESCRIBE columns: Field, Type, Null, Key, Default, Extra
      columns: ((await exec(`DESCRIBE ${name}`))[0]?.values ?? []).map((r) => ({
        name: String(r[0]),
        type: String(r[1] ?? ''),
        primary: r[3] === 'PRI',
      })),
    })),
  )
  return inferLinks(tables)
}

/** Every table with its columns, types, keys and guessed links. */
export function useSchemaTables(): Ref<SchemaTable[]> {
  const packStore = usePackStore()
  const db = useDb()
  const tables = ref<SchemaTable[]>([])

  watch(
    () => packStore.pack,
    (pack) => {
      if (!pack) return
      if (cached?.pack !== pack) {
        // A failed read isn't cached, so the next screen tries again
        const read: Promise<SchemaTable[]> = readTables(db.exec).catch(() => {
          if (cached?.tables === read) cached = null
          return []
        })
        cached = { pack, tables: read }
      }
      cached?.tables.then((t) => {
        if (packStore.pack === pack) tables.value = t
      })
    },
    { immediate: true },
  )
  return tables
}

/** Table name → column names, for the editor's suggestions. */
export function useSchema(): ComputedRef<Schema> {
  const tables = useSchemaTables()
  return computed(() => Object.fromEntries(tables.value.map((t) => [t.name, t.columns.map((c) => c.name)])))
}
