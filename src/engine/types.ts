import type { SqlValue } from 'sql.js'

/** One statement's result: column names (kept even when no rows come back) and rows. */
export interface ResultSet {
  columns: string[]
  values: SqlValue[][]
  /** The statement that produced it. */
  sql?: string
}

export interface Engine {
  /** Run one or more `;`-separated statements; one result set per statement that returns columns. */
  exec(sql: string): ResultSet[]
  close(): void
}
