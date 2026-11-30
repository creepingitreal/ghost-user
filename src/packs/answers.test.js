import { describe, it, expect } from 'vitest'
import { parseNumber, normalizeText, revealsAnswer, checkAnswer } from './answers.js'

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
