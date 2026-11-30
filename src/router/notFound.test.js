import { describe, it, expect } from 'vitest'
import { notFound, notFoundRoute, setNotFound } from './notFound.js'

describe('notFoundRoute', () => {
    it('keeps the requested address and records why it was not found', () => {
        const to = { path: '/nexus-breach/basic/nope', query: { a: '1' }, hash: '#x' }
        expect(notFoundRoute(to, { kind: 'task', pack: 'nexus-breach', track: 'basic', task: 'nope' })).toEqual({
            name: 'not-found',
            params: { pathMatch: ['nexus-breach', 'basic', 'nope'] },
            query: { a: '1' },
            hash: '#x',
        })
        expect(notFound).toEqual({ kind: 'task', pack: 'nexus-breach', track: 'basic', task: 'nope' })
    })

    it('clears earlier details', () => {
        setNotFound({ kind: 'pack', pack: 'x' })
        setNotFound({})
        expect(notFound).toEqual({ kind: null, pack: null, track: null, task: null })
    })
})
