import { buildRelationshipRows, buildTeiRows, exportFileName, toCSV } from '../exportGraph'

const headers = {
    tei: 'TEI ID', program: 'Program', role: 'Role', relationships: 'Relationships',
    cluster: 'Cluster', clusterSize: 'Cluster size',
    relationship: 'Relationship ID', type: 'Relationship type',
    fromId: 'From TEI ID', fromLabel: 'From label', toId: 'To TEI ID', toLabel: 'To label',
}
const nodes = [
    { id: 'case1', label: 'Ana', value: 1 },
    { id: 'contact1', label: '', value: 1 },
]
const edges = [{ id: 'r1', relationshipType: 'rt1', from: 'case1', to: 'contact1' }]
const instances = {
    case1: { id: 'case1', group: 0, attributes: { name: 'Ana', phone: '090' } },
    contact1: { id: 'contact1', group: 1, attributes: { name: 'Binh', age: '30' } },
}

describe('toCSV', () => {
    it('quotes values with commas, quotes or line breaks', () => {
        expect(toCSV([['a,b', 'say "hi"', 'x\ny', 1, undefined]])).toBe('"a,b","say ""hi""","x\ny",1,')
    })
})

describe('buildTeiRows', () => {
    it('lists drawn TEIs with cluster and all attribute columns', () => {
        const rows = buildTeiRows({
            nodes, edges, instances, headers,
            attributeNames: { name: 'Full name' },
            describe: tei => ({ program: tei.group === 0 ? 'Case' : 'Contact', role: 'r' }),
        })
        expect(rows).toEqual([
            ['TEI ID', 'Program', 'Role', 'Relationships', 'Cluster', 'Cluster size', 'Full name', 'phone', 'age'],
            ['case1', 'Case', 'r', 1, 1, 2, 'Ana', '090', undefined],
            ['contact1', 'Contact', 'r', 1, 1, 2, 'Binh', undefined, '30'],
        ])
    })
})

describe('buildRelationshipRows', () => {
    it('lists drawn edges with type names and labels', () => {
        const rows = buildRelationshipRows({ nodes, edges, headers, relationshipTypeNames: { rt1: 'Case to contact' } })
        expect(rows[1]).toEqual(['r1', 'Case to contact', 'case1', 'Ana', 'contact1', ''])
    })
})

describe('exportFileName', () => {
    it('joins name and dates and removes characters not allowed in file names', () => {
        expect(exportFileName('Cases: Bo/Kenema', { startDate: '2026-01-01', endDate: '2026-01-31' }, 'teis', 'csv'))
            .toBe('Cases_Bo_Kenema_2026-01-01_2026-01-31_teis.csv')
    })
})
