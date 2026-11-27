import { getLegendItems } from '../legendItems'
import { IN_FILTER, inFilterBorderColor, OUTSIDE_FILTER } from '../../graph/createVisJsConfig'

const visualization = {
    selectedRTs: ['rt1'],
    teTemplates: [
        { name: 'Case', color: 'red' },
        { name: 'Contact', color: 'blue' },
    ],
}

describe('getLegendItems', () => {
    it('lists programs, other program and relationship types', () => {
        const items = getLegendItems({ visualization, stats: { 0: 3, 1: 5 }, edgeStats: { rt1: 4 }, relationshipTypeNames: { rt1: 'Contact of' } })
        expect(items.map(item => item.text)).toEqual([
            'Case (3)',
            'Contact (5)',
            'Enrolled in other program (0)',
            'Contact of (4)',
        ])
    })

    it('splits the main program into in-filter and related TEIs in the period view', () => {
        const items = getLegendItems({ visualization, stats: { 0: 3, [IN_FILTER]: 2, [OUTSIDE_FILTER]: 1 } })
        expect(items[0]).toMatchObject({ text: 'Case, in the filter (2)', borderColor: inFilterBorderColor })
        expect(items[1]).toMatchObject({ text: 'Case, related, outside the filter (1)', role: undefined })
        expect(items[1].borderColor).toBeUndefined()
    })

    it('shows no "outside" row when every main TEI is in the filter', () => {
        const items = getLegendItems({ visualization, stats: { 0: 2, [IN_FILTER]: 2 } })
        expect(items.map(item => item.text).slice(0, 2)).toEqual(['Case, in the filter (2)', 'Contact (0)'])
    })
})
