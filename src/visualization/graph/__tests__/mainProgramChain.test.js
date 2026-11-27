import { OTHER_GROUP } from '../../../data/lookup'
import { keepMainProgramChain } from '../mainProgramChain'

const tei = (id, group, links = []) => ({
    id,
    group,
    relationships: links.map(([from, to]) => ({ from, to })),
})

describe('keepMainProgramChain', () => {
    // root(case) -> contactX -> caseB ; root -> contactY (dead end) ;
    // caseB -> other1 (dead end) ; contactX -> contactZ -> caseC
    const links = [
        ['root', 'contactX'], ['contactX', 'caseB'], ['root', 'contactY'],
        ['caseB', 'other1'], ['contactX', 'contactZ'], ['contactZ', 'caseC'],
    ]
    const linksOf = id => links.filter(([from, to]) => from === id || to === id)
    const instances = Object.fromEntries([
        tei('root', 0, linksOf('root')),
        tei('contactX', 1, linksOf('contactX')),
        tei('caseB', 0, linksOf('caseB')),
        tei('contactY', 1, linksOf('contactY')),
        tei('other1', OTHER_GROUP, linksOf('other1')),
        tei('contactZ', 1, linksOf('contactZ')),
        tei('caseC', 0, linksOf('caseC')),
    ].map(t => [t.id, t]))

    it('keeps cases and the people linking them to the traced TEI', () => {
        expect(Object.keys(keepMainProgramChain(instances, 'root')).sort()).toEqual(
            ['caseB', 'caseC', 'contactX', 'contactZ', 'root']
        )
    })

    it('always keeps the traced TEI, even when it is not a case', () => {
        const kept = keepMainProgramChain(instances, 'contactY')
        expect(Object.keys(kept)).toContain('contactY')
        // contactY -> root -> ... every case is still reached through root
        expect(Object.keys(kept)).toEqual(expect.arrayContaining(['root', 'caseB', 'caseC']))
        expect(Object.keys(kept)).not.toContain('other1')
    })

    it('leaves the data as it is when the traced TEI is missing', () => {
        expect(keepMainProgramChain(instances, 'nope')).toBe(instances)
    })
})
