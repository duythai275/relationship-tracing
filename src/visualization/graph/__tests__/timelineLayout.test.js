import { getTimelineLayout, rowHeight } from '../timelineLayout'

const edge = (from, to) => ({ from, to })

describe('getTimelineLayout', () => {
    // A -> B -> C (traced) -> D, dated in that order
    const ids = ['C', 'A', 'D', 'B']
    const edges = [edge('A', 'B'), edge('B', 'C'), edge('C', 'D')]
    const dates = { A: '2026-09-30', B: '2026-10-12', C: '2026-10-19', D: '2026-10-27' }
    const { positions, axis } = getTimelineLayout(ids, edges, 'C', dates)

    it('places TEIs left to right by date', () => {
        expect(positions.A.x).toBe(0)
        expect(positions.A.x < positions.B.x && positions.B.x < positions.C.x && positions.C.x < positions.D.x).toBe(true)
        expect(positions.D.x).toBeCloseTo(27 * axis.pxPerDay)
    })

    it('gives each TEI its own row, earliest at the top', () => {
        expect(['A', 'B', 'C', 'D'].map(id => positions[id].y)).toEqual([0, 1, 2, 3].map(row => row * rowHeight))
        expect(axis.rowCount).toBe(4)
    })

    it('draws grid lines across the range', () => {
        expect(axis.ticks[0]).toEqual({ x: 0, date: '2026-09-30' })
        expect(axis.ticks.every(tick => tick.date <= '2026-10-27')).toBe(true)
        expect(axis.ticks.length).toBeGreaterThan(1)
    })

    it('orders TEIs with the same date by distance from the traced TEI', () => {
        const same = { R: '2026-01-01', far: '2026-01-01', near: '2026-01-01' }
        const layout = getTimelineLayout(['far', 'near', 'R'], [edge('R', 'near'), edge('near', 'far')], 'R', same)
        expect(['R', 'near', 'far'].map(id => layout.positions[id].y)).toEqual([0, rowHeight, 2 * rowHeight])
    })

    it('puts TEIs without a date at the start, and needs at least one date', () => {
        const layout = getTimelineLayout(['A', 'x'], [edge('A', 'x')], 'A', { A: '2026-01-05' })
        expect(layout.positions.x.x).toBe(0)
        expect(getTimelineLayout(['x'], [], 'x', {})).toBeNull()
    })
})
