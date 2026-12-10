import { describe, expect, it } from 'vitest'
import { insertText } from './insertText'

describe('insertText', () => {
  it('inserts into an empty query', () => {
    expect(insertText('', 0, 0, 'users')).toEqual({ doc: 'users', cursor: 5 })
  })

  it('adds a space after a word', () => {
    expect(insertText('SELECT * FROM', 13, 13, 'users')).toEqual({ doc: 'SELECT * FROM users', cursor: 19 })
  })

  it('adds no space after a space, comma, dot or bracket', () => {
    expect(insertText('SELECT ', 7, 7, 'id').doc).toBe('SELECT id')
    expect(insertText('SELECT id,', 10, 10, 'email').doc).toBe('SELECT id,email')
    expect(insertText('SELECT u.', 9, 9, 'email').doc).toBe('SELECT u.email')
    expect(insertText('COUNT(', 6, 6, 'id').doc).toBe('COUNT(id')
  })

  it('separates the insert from a word straight after the cursor', () => {
    expect(insertText('SELECT FROM users', 7, 7, 'id')).toEqual({ doc: 'SELECT id FROM users', cursor: 9 })
  })

  it('replaces the selection', () => {
    expect(insertText('SELECT name FROM users', 7, 11, 'email').doc).toBe('SELECT email FROM users')
  })
})
