import { fetchPeriodData } from '../fetchPeriodData'
import { maxGraphSize, OTHER_GROUP } from '../lookup'
import { apiTei, fakeEngine, parameters, rel, visualization } from '../__fixtures__/tracker'

describe('fetchPeriodData', () => {
    it('fetches main TEIs, then related TEIs by id into their groups', async () => {
        const engine = fakeEngine(
            {
                pager: { total: 1 },
                trackedEntities: [
                    apiTei('case1', ['caseProg'], [
                        rel('r1', 'rt1', 'case1', 'contact1'),
                        rel('r2', 'rt1', 'case1', 'other1'),
                        rel('r3', 'rt1', 'case1', 'hidden1'),
                    ]),
                ],
            },
            {
                contactProg: [apiTei('contact1', ['contactProg'])],
                person: [apiTei('contact1', ['contactProg']), apiTei('other1', ['tbProg'])],
            }
        )

        const result = await fetchPeriodData(engine, visualization, parameters)

        expect(engine.calls[0]).toMatchObject({
            program: 'caseProg',
            orgUnit: 'ou1',
            startDate: '2026-01-01',
            endDate: '2026-01-31T23:59:59.999',
        })
        expect(result.instances.case1).toMatchObject({ group: 0, inFilter: true })
        expect(result.instances.contact1.group).toBe(1)
        expect(result.instances.contact1.inFilter).toBeUndefined()
        expect(result.instances.other1.group).toBe(OTHER_GROUP)
        expect(result.missingCount).toBe(1) // hidden1: no access
        expect(result.overflown).toBe(false)
    })

    it('looks up all programs at once, the earlier template winning', async () => {
        const both = apiTei('both1', ['caseProg', 'contactProg'])
        const engine = fakeEngine(
            {
                pager: { total: 1 },
                trackedEntities: [apiTei('case1', ['caseProg'], [rel('r1', 'rt1', 'case1', 'both1')])],
            },
            // The contact program answers too, but the main program comes first
            { caseProg: [both], contactProg: [both], person: [both] }
        )
        const result = await fetchPeriodData(engine, visualization, parameters)
        // A main program TEI found through a relationship, outside the filter
        expect(result.instances.both1).toMatchObject({ group: 0, inFilter: false })
        // Main query + one request per program; no type lookup needed
        expect(engine.calls.map(call => call.program || call.trackedEntityType)).toEqual([
            'caseProg', 'caseProg', 'contactProg',
        ])
    })

    it('looks up TEIs of selected relationship types that no template uses', async () => {
        const engine = fakeEngine(
            {
                pager: { total: 1 },
                trackedEntities: [apiTei('case1', ['caseProg'], [rel('r1', 'rt2', 'case1', 'dog1')])],
            },
            { animal: [apiTei('dog1', [])] }
        )
        const result = await fetchPeriodData(
            engine,
            { ...visualization, selectedRTs: ['rt1', 'rt2'], selectedTEs: ['person', 'animal'] },
            parameters
        )
        expect(result.instances.dog1.group).toBe(OTHER_GROUP)
        expect(result.missingCount).toBe(0)
    })

    it('reports the real total when the main query is capped', async () => {
        const engine = fakeEngine(
            { pager: { total: 3811 }, trackedEntities: [apiTei('case1', ['caseProg'])] },
            {}
        )
        const result = await fetchPeriodData(engine, visualization, parameters)
        expect(result).toMatchObject({ overflown: true, mainCount: 1, mainTotal: 3811 })
    })

    it('stops before the ID lookups when the graph would be too large', async () => {
        const relationships = Array.from({ length: maxGraphSize }, (_, i) =>
            rel(`r${i}`, 'rt1', 'case1', `contact${i}`)
        )
        const engine = fakeEngine(
            { pager: { total: 1 }, trackedEntities: [apiTei('case1', ['caseProg'], relationships)] },
            {}
        )
        const result = await fetchPeriodData(engine, visualization, parameters)
        expect(result).toMatchObject({ tooLarge: true, requestedCount: maxGraphSize + 1 })
        expect(engine.calls).toHaveLength(1)
    })
})
