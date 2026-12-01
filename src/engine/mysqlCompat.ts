// MySQL compatibility layer for the SQLite (sql.js) engine.
//
// Learners write MySQL; the sandbox runs SQLite. This module bridges the gap:
//   - splitStatements()        split a script on `;`, ignoring quotes and comments
//   - translateStatement()     map MySQL-only commands (SHOW TABLES, DESCRIBE…) to SQLite
//   - registerMysqlFunctions() add MySQL-named functions (NOW, CONCAT, DATE_FORMAT…)
//   - caseInsensitiveSchema()  give TEXT columns MySQL's default case-insensitive collation
//   - toMysqlError()           reword common SQLite errors in MySQL style
//
// Pure functions only — sql.js is imported for its types alone — so it can be unit-tested in isolation.

import type { Database, SqlValue } from 'sql.js'

export const READ_ONLY_MESSAGE =
  'This is a read-only forensic mirror — only queries that read data (SELECT, SHOW, DESCRIBE) are allowed.'

// ── Statement splitter ────────────────────────────────────────────────────────
// Honours '…', "…" and `…` quoting, and strips `--`, `#` and /* */ comments
// so a `;` or quote inside a comment can't break the split.
export function splitStatements(sql: string): string[] {
  const out: string[] = []
  let cur = ''
  let i = 0
  const n = sql.length

  const push = () => {
    const s = cur.trim()
    if (s) out.push(s)
    cur = ''
  }

  while (i < n) {
    const ch = sql[i]
    const next = sql[i + 1]

    if (ch === "'" || ch === '"' || ch === '`') {
      let j = i + 1
      while (j < n) {
        if (sql[j] === '\\' && ch !== '`') {
          j += 2
          continue
        }
        if (sql[j] === ch) {
          // A doubled quote ('' or "") is an escaped quote, not the end
          if (sql[j + 1] === ch) {
            j += 2
            continue
          }
          break
        }
        j++
      }
      cur += sql.slice(i, j + 1)
      i = j + 1
      continue
    }

    if ((ch === '-' && next === '-') || ch === '#') {
      while (i < n && sql[i] !== '\n') i++
      continue
    }

    if (ch === '/' && next === '*') {
      const end = sql.indexOf('*/', i + 2)
      i = end === -1 ? n : end + 2
      cur += ' '
      continue
    }

    if (ch === ';') {
      push()
      i++
      continue
    }

    cur += ch
    i++
  }
  push()
  return out
}

// ── Command translation ───────────────────────────────────────────────────────
const IDENT = '`?([A-Za-z_][A-Za-z0-9_]*)`?'

const UNSUPPORTED: [RegExp, string][] = [
  [
    /^SHOW\s+(DATABASES|SCHEMAS)\b/i,
    'SHOW DATABASES isn’t available in this sandbox — there is only one database. Try SHOW TABLES.',
  ],
  [/^USE\s+/i, 'USE isn’t needed in this sandbox — you’re already connected to the investigation database.'],
  [
    /^(CREATE\s+(PROCEDURE|FUNCTION|TRIGGER|EVENT|USER)|CALL|DELIMITER)\b/i,
    'Stored procedures, functions and triggers aren’t supported in this sandbox.',
  ],
  [/^(SET|GRANT|REVOKE|LOCK|UNLOCK|FLUSH|KILL)\b/i, 'Server administration commands aren’t supported in this sandbox.'],
  // SQLite-only commands: not MySQL, and some could bypass read-only mode
  [
    /^(PRAGMA|ATTACH|DETACH|VACUUM|REINDEX|ANALYZE)\b/i,
    'That command isn’t part of MySQL and isn’t supported in this sandbox.',
  ],
  [
    /^SHOW\b/i,
    'That SHOW command isn’t supported in this sandbox. Supported: SHOW TABLES, SHOW COLUMNS FROM <table>, SHOW CREATE TABLE <table>.',
  ],
]

const WRITE = /^(INSERT|UPDATE|DELETE|REPLACE|DROP|ALTER|CREATE|TRUNCATE|RENAME)\b/i

export type Translation =
  | { type: 'sql'; sql: string }
  | { type: 'describe'; table: string }
  | { type: 'showCreate'; table: string }
  | { type: 'error'; message: string }

/** Translate one MySQL statement into something the SQLite engine can run. */
export function translateStatement(stmt: string, { dbName = 'sandbox' } = {}): Translation {
  const s = stmt.trim()

  if (/^SHOW\s+TABLES$/i.test(s)) {
    return {
      type: 'sql',
      sql: `SELECT name AS "Tables_in_${dbName}" FROM sqlite_master
                  WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%'
                  ORDER BY name`,
    }
  }

  let m =
    s.match(new RegExp(`^(?:DESCRIBE|DESC|EXPLAIN)\\s+${IDENT}$`, 'i')) ??
    s.match(new RegExp(`^SHOW\\s+(?:FULL\\s+)?(?:COLUMNS|FIELDS)\\s+(?:FROM|IN)\\s+${IDENT}$`, 'i'))
  if (m) return { type: 'describe', table: m[1] }

  m = s.match(new RegExp(`^SHOW\\s+CREATE\\s+TABLE\\s+${IDENT}$`, 'i'))
  if (m) return { type: 'showCreate', table: m[1] }

  for (const [re, message] of UNSUPPORTED) {
    if (re.test(s)) return { type: 'error', message }
  }

  if (WRITE.test(s)) return { type: 'error', message: READ_ONLY_MESSAGE }

  return { type: 'sql', sql: s }
}

// Run by the engine for `describe` — mirrors MySQL's DESCRIBE column layout.
export const DESCRIBE_SQL = `
    SELECT name AS "Field",
           type AS "Type",
           CASE WHEN "notnull" THEN 'NO' ELSE 'YES' END AS "Null",
           CASE WHEN pk > 0 THEN 'PRI' ELSE '' END AS "Key",
           dflt_value AS "Default",
           '' AS "Extra"
    FROM pragma_table_info(?)
    ORDER BY cid`

// ── Case-insensitive text ─────────────────────────────────────────────────────
// MySQL's default collation compares text case-insensitively ('admin' = 'ADMIN');
// SQLite's doesn't. Add COLLATE NOCASE to text columns in CREATE TABLE statements
// that don't already declare a collation.
const TEXT_TYPE = /\b(TEXT|CLOB|(?:VAR)?CHAR\s*\(\s*\d+\s*\))(?![^,]*\bCOLLATE\b)/gi

export function caseInsensitiveSchema(sql: string): string {
  return (
    splitStatements(sql)
      .map((stmt) => (/^CREATE\s+TABLE\b/i.test(stmt) ? withNocase(stmt) : stmt))
      .join(';\n') + ';'
  )
}

function withNocase(createStmt: string): string {
  // Only rewrite outside string literals (e.g. leave DEFAULT 'TEXT' alone)
  return createStmt.replace(
    /('(?:[^']|'')*')|([^']+)/g,
    (_, str: string | undefined, code: string) => str ?? code.replace(TEXT_TYPE, '$1 COLLATE NOCASE'),
  )
}

// ── MySQL functions ───────────────────────────────────────────────────────────
const pad = (v: number, len = 2) => String(v).padStart(len, '0')

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export interface DateParts {
  y: number
  mo: number
  d: number
  h: number
  mi: number
  s: number
}

// Parse 'YYYY-MM-DD[ HH:MM[:SS]]'. Returns null for bad input, like MySQL.
export function parseDateTime(v: unknown): DateParts | null {
  if (v === null || v === undefined) return null
  const m = String(v)
    .trim()
    .match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/)
  if (!m) return null
  const [y, mo, d, h = 0, mi = 0, s = 0] = m.slice(1).map((x) => (x === undefined ? undefined : Number(x))) as number[]
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null
  return { y, mo, d, h, mi, s }
}

const dayNumber = ({ y, mo, d }: Pick<DateParts, 'y' | 'mo' | 'd'>) => Math.floor(Date.UTC(y, mo - 1, d) / 86_400_000)

const formatDateTime = (dt: DateParts) => `${dt.y}-${pad(dt.mo)}-${pad(dt.d)} ${pad(dt.h)}:${pad(dt.mi)}:${pad(dt.s)}`

function nowParts(): DateParts {
  const n = new Date()
  return {
    y: n.getFullYear(),
    mo: n.getMonth() + 1,
    d: n.getDate(),
    h: n.getHours(),
    mi: n.getMinutes(),
    s: n.getSeconds(),
  }
}

export function dateFormat(value: unknown, format: unknown): string | null {
  const dt = parseDateTime(value)
  if (!dt || format === null || format === undefined) return null
  const weekday = new Date(Date.UTC(dt.y, dt.mo - 1, dt.d)).getUTCDay()
  const h12 = dt.h % 12 || 12
  const ampm = dt.h < 12 ? 'AM' : 'PM'
  const yday = dayNumber(dt) - dayNumber({ y: dt.y, mo: 1, d: 1 }) + 1
  const map: Record<string, string | number> = {
    Y: dt.y,
    y: pad(dt.y % 100),
    m: pad(dt.mo),
    c: dt.mo,
    d: pad(dt.d),
    e: dt.d,
    H: pad(dt.h),
    k: dt.h,
    h: pad(h12),
    I: pad(h12),
    l: h12,
    i: pad(dt.mi),
    s: pad(dt.s),
    S: pad(dt.s),
    p: ampm,
    M: MONTHS[dt.mo - 1],
    b: MONTHS[dt.mo - 1].slice(0, 3),
    W: DAYS[weekday],
    a: DAYS[weekday].slice(0, 3),
    w: weekday,
    j: pad(yday, 3),
    T: `${pad(dt.h)}:${pad(dt.mi)}:${pad(dt.s)}`,
    r: `${pad(h12)}:${pad(dt.mi)}:${pad(dt.s)} ${ampm}`,
    '%': '%',
  }
  return String(format).replace(/%(.)/g, (_, spec: string) => (spec in map ? String(map[spec]) : spec))
}

const part = (key: keyof DateParts) => (v: unknown) => parseDateTime(v)?.[key] ?? null

// MySQL truthiness: non-NULL and numerically non-zero ('abc' → 0, '1abc' → 1)
const truthy = (v: unknown) => v !== null && v !== undefined && (parseFloat(String(v)) || 0) !== 0

const MAX_CONCAT_ARGS = 32

/** Register MySQL-named functions on a sql.js Database. */
export function registerMysqlFunctions(db: Database): void {
  const fns: Record<string, (...args: SqlValue[]) => SqlValue> = {
    NOW: () => formatDateTime(nowParts()),
    CURDATE: () => formatDateTime(nowParts()).slice(0, 10),
    DATE_FORMAT: dateFormat,
    DATEDIFF: (a, b) => {
      const x = parseDateTime(a),
        y = parseDateTime(b)
      return x && y ? dayNumber(x) - dayNumber(y) : null
    },
    YEAR: part('y'),
    MONTH: part('mo'),
    DAY: part('d'),
    DAYOFMONTH: part('d'),
    HOUR: part('h'),
    MINUTE: part('mi'),
    SECOND: part('s'),
    IF: (cond, a, b) => (truthy(cond) ? a : b),
  }
  for (const [name, fn] of Object.entries(fns)) db.create_function(name, fn)

  // sql.js registers a function with fn.length arguments, so variadic CONCAT
  // is registered once per arity. MySQL CONCAT returns NULL if any arg is NULL.
  for (let arity = 1; arity <= MAX_CONCAT_ARGS; arity++) {
    const concat = (...args: SqlValue[]) => (args.some((a) => a === null || a === undefined) ? null : args.join(''))
    Object.defineProperty(concat, 'length', { value: arity })
    db.create_function('CONCAT', concat)
  }
}

// ── Error wording ─────────────────────────────────────────────────────────────
export function toMysqlError(message: string, { dbName = 'sandbox' } = {}): string {
  const rules: [RegExp, (...m: string[]) => string][] = [
    [/no such column: (.+)/i, (_, c) => `Unknown column '${c}' in 'field list'`],
    [/no such table: (?:main\.)?(.+)/i, (_, t) => `Table '${dbName}.${t}' doesn't exist`],
    [/no such function: (.+)/i, (_, f) => `FUNCTION ${f} does not exist (not supported in this sandbox)`],
    [/near "(.+?)": syntax error/i, (_, t) => `You have an error in your SQL syntax near '${t}'`],
    [/incomplete input/i, () => 'You have an error in your SQL syntax: the query ended unexpectedly'],
    [/ambiguous column name: (.+)/i, (_, c) => `Column '${c}' in field list is ambiguous`],
    [/attempt to write a readonly database/i, () => READ_ONLY_MESSAGE],
  ]
  for (const [re, fmt] of rules) {
    const m = message.match(re)
    if (m) return fmt(...m)
  }
  return message
}
