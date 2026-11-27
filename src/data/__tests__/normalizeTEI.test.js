import { normalizeTEI, normalizeTEIList } from '../normalizeTEI'

const apiTei = {
    trackedEntity: 'tei1',
    attributes: [{ attribute: 'name', value: 'Ana' }],
    enrollments: [
        { program: 'caseProgra1', enrolledAt: '2026-03-15T00:00:00.000' },
        { program: 'caseProgra1', enrolledAt: '2026-02-01T10:00:00.000' },
        { program: 'tbProgram01' },
    ],
    relationships: [
        {
            relationship: 'rel1',
            relationshipType: 'rt1',
            from: { trackedEntity: { trackedEntity: 'tei1' } },
            to: { trackedEntity: { trackedEntity: 'tei2' } },
        },
        {
            relationship: 'rel2',
            relationshipType: 'rt2',
            from: { trackedEntity: { trackedEntity: 'tei1' } },
            to: { event: { event: 'ev1' } },
        },
    ],
}

describe('normalizeTEI', () => {
    it('flattens attributes, enrollments and relationships', () => {
        expect(normalizeTEI(apiTei)).toEqual({
            id: 'tei1',
            attributes: { name: 'Ana' },
            enrollments: ['caseProgra1', 'caseProgra1', 'tbProgram01'],
            enrolledAt: { caseProgra1: '2026-02-01' },
            relationships: [
                { id: 'rel1', type: 'rt1', from: 'tei1', to: 'tei2' },
                { id: 'rel2', type: 'rt2', from: 'tei1', to: null },
            ],
        })
    })

    it('handles missing lists', () => {
        expect(normalizeTEI({ trackedEntity: 'tei1' })).toEqual({
            id: 'tei1',
            attributes: {},
            enrollments: [],
            enrolledAt: {},
            relationships: [],
        })
    })
})

describe('normalizeTEIList', () => {
    it('reads the total from the pager', () => {
        const result = normalizeTEIList({ pager: { total: 3811 }, trackedEntities: [apiTei] })
        expect(result.total).toBe(3811)
        expect(result.instances).toHaveLength(1)
    })

    it('reads a top-level total', () => {
        expect(normalizeTEIList({ total: 5, trackedEntities: [] }).total).toBe(5)
    })

    it('leaves total undefined without totalPages', () => {
        expect(normalizeTEIList({ trackedEntities: [] }).total).toBeUndefined()
    })
})
