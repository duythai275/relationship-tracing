import { fetchTraceData } from '../fetchTraceData'
import { maxGraphSize, OTHER_GROUP } from '../lookup'
import { apiTei, fakeEngine, rel, visualization } from '../__fixtures__/tracker'

describe('fetchTraceData', () => {
    // a -rt1-> b -other-> c -rt1-> d ; b -> hidden (no access); x unrelated
    const byScope = {
        caseProg: [
            apiTei('a', ['caseProg'], [rel('r1', 'rt1', 'a', 'b')]),
            apiTei('c', ['caseProg'], [rel('r2', 'other', 'b', 'c'), rel('r3', 'rt1', 'c', 'd')]),
        ],
        contactProg: [
            apiTei('b', ['contactProg'], [
                rel('r1', 'rt1', 'a', 'b'),
                rel('r2', 'other', 'b', 'c'),
                rel('r4', 'rt1', 'b', 'hidden'),
            ]),
        ],
        animal: [apiTei('d', [], [rel('r3', 'rt1', 'c', 'd')]), apiTei('x', [])],
    }

    it('follows all relationship types, level by level, until nothing new is found', async () => {
        const engine = fakeEngine({}, byScope)
        const result = await fetchTraceData(engine, visualization, 'a', ['person', 'animal'])
        expect(Object.keys(result.instances).sort()).toEqual(['a', 'b', 'c', 'd'])
        expect(result.instances.a.group).toBe(0)
        expect(result.instances.b.group).toBe(1)
        expect(result.instances.d.group).toBe(OTHER_GROUP)
        expect(result).toMatchObject({ levels: 3, truncated: false, missingCount: 1 })
        // hidden is looked up once, not again at every level
        expect(engine.calls.filter(call => call.ids.includes('hidden'))).toHaveLength(4)
    })

    it('stops after the given number of levels', async () => {
        const result = await fetchTraceData(fakeEngine({}, byScope), visualization, 'a', ['person', 'animal'], 2)
        expect(Object.keys(result.instances).sort()).toEqual(['a', 'b', 'c'])
        expect(result).toMatchObject({ levels: 2, hasMore: true, truncated: false })
    })

    it('has nothing more after the last level of the network', async () => {
        const result = await fetchTraceData(fakeEngine({}, byScope), visualization, 'a', ['person', 'animal'], 3)
        expect(result).toMatchObject({ levels: 3, hasMore: false })
    })

    it('reports a TEI that cannot be found', async () => {
        const result = await fetchTraceData(fakeEngine({}, byScope), visualization, 'nope', ['person'])
        expect(result.rootNotFound).toBe(true)
    })

    it('stops before a level that would exceed the graph size', async () => {
        const relationships = Array.from({ length: maxGraphSize }, (_, i) =>
            rel(`r${i}`, 'rt1', 'a', `contact${i}`)
        )
        const engine = fakeEngine({}, { caseProg: [apiTei('a', ['caseProg'], relationships)] })
        const result = await fetchTraceData(engine, visualization, 'a', ['person'])
        expect(result).toMatchObject({ levels: 0, truncated: true })
        expect(Object.keys(result.instances)).toEqual(['a'])
    })
})
