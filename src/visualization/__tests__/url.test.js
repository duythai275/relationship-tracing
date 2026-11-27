import { isUid, maxTraceLevels, parseQuery, parseTrace, stringifyQuery } from '../url'

describe('parseTrace', () => {
    it('reads the TEI and the number of hops', () => {
        expect(parseTrace('?tei=abcdefghij1&hops=4')).toEqual({ tei: 'abcdefghij1', hops: '4' })
        expect(parseTrace('?tei=abcdefghij1&hops=all')).toEqual({ tei: 'abcdefghij1', hops: 'all' })
    })

    it('uses 2 hops when missing or invalid', () => {
        expect(parseTrace('?tei=abcdefghij1').hops).toBe('2')
        expect(parseTrace('?tei=abcdefghij1&hops=9').hops).toBe('2')
    })

    it('is off without a valid UID', () => {
        expect(parseTrace('?startDate=2026-01-01')).toBeUndefined()
        expect(parseTrace('?tei=123')).toBeUndefined()
    })
})

describe('maxTraceLevels', () => {
    it('turns hops into a level limit', () => {
        expect(maxTraceLevels('3')).toBe(3)
        expect(maxTraceLevels('all')).toBe(Infinity)
    })
})

describe('parseQuery / stringifyQuery', () => {
    it('reads the period filters, all three required', () => {
        expect(parseQuery('?startDate=2026-01-01&endDate=2026-01-31&ou=abcdefghij1')).toEqual({
            startDate: '2026-01-01', endDate: '2026-01-31', orgUnit: 'abcdefghij1',
        })
        expect(parseQuery('?startDate=2026-01-01&endDate=2026-01-31')).toBeUndefined()
    })

    it('writes the period filters and the trace', () => {
        const parameters = { startDate: '2026-01-01', endDate: '2026-01-31', orgUnit: 'abcdefghij1' }
        expect(stringifyQuery(parameters, { tei: 'teiUid00001' })).toBe(
            '?startDate=2026-01-01&endDate=2026-01-31&ou=abcdefghij1&tei=teiUid00001&hops=2'
        )
        expect(stringifyQuery(undefined)).toBe('?')
    })
})

describe('isUid', () => {
    it('accepts 11 letters or digits starting with a letter', () => {
        expect(isUid('abcdefghij1')).toBe(true)
        expect(isUid('1bcdefghij1')).toBe(false)
        expect(isUid('abc')).toBe(false)
    })
})
