import { getTraceLayout, ringGap } from '../traceLayout'

const edge = (from, to) => ({ from, to })

describe('getTraceLayout', () => {
    it('puts the traced TEI in the centre and each hop on its own ring', () => {
        const { positions, rings } = getTraceLayout(
            ['root', 'a', 'b', 'a1', 'b1'],
            [edge('root', 'a'), edge('b', 'root'), edge('a', 'a1'), edge('b1', 'b'), edge('a', 'b')],
            'root'
        )
        const distance = id => Math.round(Math.hypot(positions[id].x, positions[id].y))
        expect(positions.root).toEqual({ x: 0, y: 0 })
        expect(rings.map(ring => ring.level)).toEqual([1, 2])
        expect(distance('a')).toBe(ringGap)
        expect(distance('b')).toBe(ringGap)
        expect(distance('a1')).toBe(2 * ringGap)
        expect(distance('b1')).toBe(2 * ringGap)
    })

    it('keeps the TEIs reached through a TEI inside its slice', () => {
        // root -> a -> a1, a2 ; root -> b -> b1, b2
        const { positions } = getTraceLayout(
            ['root', 'a', 'b', 'a1', 'a2', 'b1', 'b2'],
            [edge('root', 'a'), edge('root', 'b'), edge('a', 'a1'), edge('a', 'a2'), edge('b', 'b1'), edge('b', 'b2')],
            'root'
        )
        // The first branch is centred at the top, the second at the bottom
        const side = id => Math.sign(Math.round(positions[id].y))
        // a's branch on one side of the circle, b's on the other
        expect(side('a1')).toBe(side('a'))
        expect(side('a2')).toBe(side('a'))
        expect(side('b1')).toBe(side('b'))
        expect(side('b2')).toBe(side('b'))
        expect(side('a')).not.toBe(side('b'))
    })

    it('widens a ring that has many nodes', () => {
        const ids = Array.from({ length: 200 }, (_, i) => `n${i}`)
        const { rings } = getTraceLayout(['root', ...ids], ids.map(id => edge('root', id)), 'root')
        expect(rings[0].radius).toBeGreaterThan(ringGap)
    })

    it('puts TEIs without a path to the traced TEI on an outer ring', () => {
        const { positions, rings } = getTraceLayout(['root', 'a', 'x'], [edge('root', 'a')], 'root')
        expect(rings).toHaveLength(2)
        expect(rings[1].unreached).toBe(true)
        expect(positions.x).toBeDefined()
    })
})
