import { describe, it, expect } from 'vitest'
import { parseNumber, normalizeText, revealsAnswer, checkAnswer, expectedInResult, resultShowsAnswer } from './answers.js'

describe('parseNumber', () => {
    it.each([
        ['8', 8], ['8.0', 8], [' -436200 ', -436200], ['436,200', 436200], ['-436,200.00', -436200],
        ['210000.00', 210000], ['.5', 0.5], [3, 3],
    ])('%j → %j', (input, expected) => {
        expect(parseNumber(input)).toBe(expected)
    })

    it.each(['4:3', 'abc', '', '1,2', '12,34,567', null, undefined, NaN])('%j is not a number', input => {
        expect(parseNumber(input)).toBeNull()
    })
})

describe('normalizeText', () => {
    it('trims, lowercases and ignores spaces around : , / -', () => {
        expect(normalizeText('  DATA_EXFIL ')).toBe('data_exfil')
        expect(normalizeText('4 : 3')).toBe('4:3')
        expect(normalizeText('a ,  b / c - d')).toBe('a,b/c-d')
        expect(normalizeText('two   words')).toBe('two words')
    })

    it('keeps case when caseSensitive', () => {
        expect(normalizeText(' Ghost ', { caseSensitive: true })).toBe('Ghost')
    })
})

describe('revealsAnswer', () => {
    it('detects numbers by value, not by substring', () => {
        expect(revealsAnswer('e.g. 3.0', 3)).toBe(true)
        expect(revealsAnswer('around 436,200', '-436200')).toBe(false)
        expect(revealsAnswer('around 436,200', '436200')).toBe(true)
        expect(revealsAnswer('18 or more', 8)).toBe(false)
        expect(revealsAnswer('number of accounts', 3)).toBe(false)
    })

    it('detects text as a whole word or phrase, case-insensitively', () => {
        expect(revealsAnswer('try DATA_EXFIL', 'data_exfil')).toBe(true)
        expect(revealsAnswer('username', 'user')).toBe(false)
        expect(revealsAnswer('user_id:count', '4:3')).toBe(false)
        expect(revealsAnswer('like 4 : 3', '4:3')).toBe(true)
    })
})

describe('checkAnswer', () => {
    it.each([
        [' 8 ', { answer: 8 }, true],
        ['8.0', { answer: 8 }, true],
        ['436,200', { answer: 436200 }, true],
        ['-436200.00', { answer: -436200 }, true],
        ['9', { answer: 8 }, false],
        ['eight', { answer: 8 }, false],
        ['data_exfil', { answer: 'DATA_EXFIL' }, true],
        ['data_exfil', { answer: 'DATA_EXFIL', caseSensitive: true }, false],
        ['4 : 3', { answer: '4:3' }, true],
        ['12.35', { answer: 12.3456, tolerance: 0.01 }, true],
        ['12.4', { answer: 12.3456, tolerance: 0.01 }, false],
        ['210000', { answer: 210 }, false],
        ['colour', { answer: 'color', accept: ['colour'] }, true],
        ['', { answer: 8 }, false],
        [null, { answer: 'x' }, false],
    ])('%j vs %j → %s', (input, check, expected) => {
        expect(checkAnswer(input, check)).toBe(expected)
    })
})

describe('expectedInResult', () => {
    it('defaults to the answer or any accepted alternative', () => {
        expect(expectedInResult({ answer: 'a', accept: ['b'] })).toEqual([['a', 'b']])
    })
    it('uses listed values instead, each required', () => {
        expect(expectedInResult({ answer: '4:3', resultContains: [4, 3] })).toEqual([[4], [3]])
    })
    it('is off with resultContains: false', () => {
        expect(expectedInResult({ answer: 1, resultContains: false })).toBeNull()
    })
})

describe('resultShowsAnswer', () => {
    const rs = (values, columns = values[0]?.map((_, i) => `c${i}`) ?? []) => ({ columns, values })

    it('finds the answer in a cell using the answer rules', () => {
        expect(resultShowsAnswer([rs([[3]])], { answer: 3 })).toBe(true)
        expect(resultShowsAnswer([rs([['3.0']])], { answer: 3 })).toBe(true)
        expect(resultShowsAnswer([rs([['DATA_EXFIL']])], { answer: 'data_exfil' })).toBe(true)
        expect(resultShowsAnswer([rs([[12.3456]])], { answer: 12.35, tolerance: 0.01 })).toBe(true)
        expect(resultShowsAnswer([rs([[4]])], { answer: 3 })).toBe(false)
    })

    it('finds a whole word or number inside a text cell', () => {
        expect(resultShowsAnswer([rs([['Deleted 44 entries']])], { answer: 44 })).toBe(true)
        expect(resultShowsAnswer([rs([['Deleted 144 entries']])], { answer: 44 })).toBe(false)
        expect(resultShowsAnswer([rs([['user ghost_proc_44 logged in']])], { answer: 'ghost_proc_44' })).toBe(true)
    })

    it('accepts a row count equal to a whole-number answer', () => {
        expect(resultShowsAnswer([rs([['a'], ['b'], ['c']])], { answer: 3 })).toBe(true)
        expect(resultShowsAnswer([rs([['a'], ['b']])], { answer: 3 })).toBe(false)
        expect(resultShowsAnswer([rs([])], { answer: 0 })).toBe(true)
    })

    it('looks in every result set of a multi-statement run', () => {
        expect(resultShowsAnswer([rs([['x']]), rs([[7]])], { answer: 7 })).toBe(true)
    })

    it('accepts an alternative from accept', () => {
        expect(resultShowsAnswer([rs([['colour']])], { answer: 'color', accept: ['colour'] })).toBe(true)
    })

    it('requires every listed value when resultContains is a list', () => {
        const check = { answer: '4:3', resultContains: [4, 3] }
        expect(resultShowsAnswer([rs([[4, 3]])], check)).toBe(true)
        expect(resultShowsAnswer([rs([[4, 5]])], check)).toBe(false)
        expect(resultShowsAnswer([rs([['4:3']])], check)).toBe(true)
        expect(resultShowsAnswer([rs([[4], [5]])], check)).toBe(false)
    })

    it('fails with no result (no run yet, or the last run errored)', () => {
        expect(resultShowsAnswer(null, { answer: 3 })).toBe(false)
        expect(resultShowsAnswer([], { answer: 3 })).toBe(false)
    })

    it('always passes when the check is off', () => {
        expect(resultShowsAnswer(null, { answer: 3, resultContains: false })).toBe(true)
    })

    it('ignores NULL cells', () => {
        expect(resultShowsAnswer([rs([[null]])], { answer: 'null' })).toBe(false)
    })
})
