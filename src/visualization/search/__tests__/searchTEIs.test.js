import { getAttributeNames, searchTEIs } from '../searchTEIs'

const instances = {
    a: { id: 'a', attributes: { name: 'Nguyen Van A', phone: '0901234567' } },
    b: { id: 'b', attributes: { name: 'Tran Thi B', phone: '0912345678' } },
    c: { id: 'c', attributes: { name: 'Nguyen Thi C' } },
    hidden: { id: 'hidden', attributes: { name: 'Nguyen Hidden' } },
}
const nodeIds = ['a', 'b', 'c']

describe('searchTEIs', () => {
    it('matches any part of any attribute, ignoring case', () => {
        expect(searchTEIs(instances, nodeIds, 'NGUY').matches.map(m => m.id)).toEqual(['a', 'c'])
        expect(searchTEIs(instances, nodeIds, '2345678').matches).toEqual([
            { id: 'b', attribute: 'phone', value: '0912345678' },
        ])
    })

    it('only searches nodes drawn in the graph', () => {
        expect(searchTEIs(instances, nodeIds, 'hidden').total).toBe(0)
    })

    it('needs at least 2 characters', () => {
        expect(searchTEIs(instances, nodeIds, ' n ')).toEqual({ matches: [], total: 0 })
    })

    it('limits the results but counts all matches', () => {
        const result = searchTEIs(instances, nodeIds, '09', 1)
        expect(result.matches).toHaveLength(1)
        expect(result.total).toBe(2)
    })
})

describe('getAttributeNames', () => {
    it('maps attribute ids to names', () => {
        const programs = [
            { programTrackedEntityAttributes: [{ trackedEntityAttribute: { id: 'name', displayName: 'Full name' } }] },
            {},
        ]
        expect(getAttributeNames(programs)).toEqual({ name: 'Full name' })
    })
})
