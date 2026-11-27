import { collectMissingIds, getPasses, getPassesWithTypes, OTHER_GROUP } from '../lookup'

describe('collectMissingIds', () => {
    const instances = {
        a: { id: 'a', relationships: [
            { id: 'r1', type: 'rt1', from: 'a', to: 'b' },
            { id: 'r2', type: 'rt1', from: 'c', to: 'a' },
            { id: 'r3', type: 'other', from: 'a', to: 'd' },
            { id: 'r4', type: 'rt1', from: 'a', to: null },
        ] },
        b: { id: 'b', relationships: [{ id: 'r1', type: 'rt1', from: 'a', to: 'b' }] },
    }

    it('returns the unfetched ends of selected relationships, in both directions', () => {
        expect(collectMissingIds(instances, ['rt1'])).toEqual(['c'])
    })

    it('skips relationship types that are not selected', () => {
        expect(collectMissingIds(instances, [])).toEqual([])
    })

    it('follows every type when selectedRTs is null, except skipped ids', () => {
        expect(collectMissingIds(instances, null)).toEqual(['c', 'd'])
        expect(collectMissingIds(instances, null, new Set(['c']))).toEqual(['d'])
    })
})

describe('getPasses', () => {
    it('looks up programs first, then each tracked entity type', () => {
        const passes = getPasses([
            { program: 'main', te: 'person' },
            { program: 'contact', te: 'person' },
            { program: null, te: 'animal' },
        ])
        expect(passes).toEqual([
            { scope: { program: 'main' }, group: 0 },
            { scope: { program: 'contact' }, group: 1 },
            { scope: { trackedEntityType: 'person' }, group: OTHER_GROUP },
            { scope: { trackedEntityType: 'animal' }, group: 2 },
        ])
    })
})

describe('getPassesWithTypes', () => {
    it('adds the tracked entity types that no template uses', () => {
        const passes = getPassesWithTypes([{ program: 'main', te: 'person' }], ['person', 'animal'])
        expect(passes).toEqual([
            { scope: { program: 'main' }, group: 0 },
            { scope: { trackedEntityType: 'person' }, group: OTHER_GROUP },
            { scope: { trackedEntityType: 'animal' }, group: OTHER_GROUP },
        ])
    })
})
