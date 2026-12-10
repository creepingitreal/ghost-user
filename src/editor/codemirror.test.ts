import { describe, it, expect } from 'vitest'
import { tablesInQuery } from './codemirror'

describe('tablesInQuery', () => {
  it('finds tables after FROM, JOIN and DESCRIBE, in any case and with backticks', () => {
    const sql = 'select u.id from Users u left join `sessions` s on s.user_id = u.id; DESCRIBE audit_logs'
    expect([...tablesInQuery(sql)]).toEqual(['users', 'sessions', 'audit_logs'])
  })

  it('finds nothing before a table is named', () => {
    expect(tablesInQuery('SELECT username, ').size).toBe(0)
  })
})
