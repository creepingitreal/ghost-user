// The active case's tables and their columns, for the smart editor's suggestions.
// Read once per pack from the database itself (SHOW TABLES, then DESCRIBE each).
import { ref, watch, type Ref } from 'vue'
import { useDb } from './useDb'
import { usePackStore } from '../stores/packStore'
import type { Pack } from '../packs/types'

export type Schema = Record<string, string[]>

let cached: { pack: Pack; schema: Promise<Schema> } | null = null

async function readSchema(exec: (sql: string) => Promise<{ values: unknown[][] }[]>): Promise<Schema> {
  const tables = ((await exec('SHOW TABLES'))[0]?.values ?? []).map((r) => String(r[0]))
  const entries = await Promise.all(
    tables.map(async (t) => [t, ((await exec(`DESCRIBE ${t}`))[0]?.values ?? []).map((r) => String(r[0]))] as const),
  )
  return Object.fromEntries(entries)
}

export function useSchema(): Ref<Schema> {
  const packStore = usePackStore()
  const db = useDb()
  const schema = ref<Schema>({})

  watch(
    () => packStore.pack,
    (pack) => {
      if (!pack) return
      if (cached?.pack !== pack) {
        // A failed read isn't cached, so the next editor tries again
        const schema: Promise<Schema> = readSchema(db.exec).catch(() => {
          if (cached?.schema === schema) cached = null
          return {}
        })
        cached = { pack, schema }
      }
      cached?.schema.then((s) => {
        if (packStore.pack === pack) schema.value = s
      })
    },
    { immediate: true },
  )
  return schema
}
