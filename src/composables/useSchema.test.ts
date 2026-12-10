import { describe, expect, it } from 'vitest'
import { inferLinks, type SchemaTable } from './useSchema'

const col = (name: string, primary = false) => ({ name, type: 'INTEGER', primary })
const table = (name: string, ...columns: ReturnType<typeof col>[]): SchemaTable => ({ name, columns })
const links = (tables: SchemaTable[]) =>
  inferLinks(tables).flatMap((t) =>
    t.columns.filter((c) => c.references).map((c) => `${t.name}.${c.name} → ${c.references}`),
  )

describe('inferLinks', () => {
  it('links x_id to the plural table’s primary key', () => {
    expect(links([table('users', col('id', true)), table('sessions', col('id', true), col('user_id'))])).toEqual([
      'sessions.user_id → users.id',
    ])
  })

  it('handles singular, -es and -ies table names', () => {
    const tables = [
      table('staff', col('id', true)),
      table('boxes', col('id', true)),
      table('companies', col('id', true)),
      table('orders', col('id', true), col('staff_id'), col('box_id'), col('company_id')),
    ]
    expect(links(tables)).toEqual([
      'orders.staff_id → staff.id',
      'orders.box_id → boxes.id',
      'orders.company_id → companies.id',
    ])
  })

  it('leaves a column alone when there is no such table, or it has no primary key', () => {
    expect(links([table('payments', col('id', true), col('bill_id')), table('bills', col('ref'))])).toEqual([])
  })

  it('never guesses other matches, such as shared IP columns', () => {
    const tables = [
      table('sessions', col('id', true), col('ip_address')),
      table('network_events', col('id', true), col('src_ip')),
    ]
    expect(links(tables)).toEqual([])
  })

  it('is case-insensitive and ignores a table pointing at itself', () => {
    expect(links([table('Users', col('ID', true), col('user_id')), table('logs', col('USER_ID'))])).toEqual([
      'logs.USER_ID → Users.ID',
    ])
  })
})
