import { OTHER_GROUP } from '../../../data/lookup'
import {
    addDays,
    findStepIndex,
    getNodeDates,
    getStepDays,
    getTimelineSteps,
    getVisibleIds,
    getVisibleStats,
} from '../timeline'

const teTemplates = [{ program: 'caseProg' }, { program: 'contactProg' }, { program: null }]
const tei = (id, group, enrolledAt = {}) => ({ id, group, enrolledAt })
const instances = {
    case1: tei('case1', 0, { caseProg: '2026-03-10', tbProg: '2025-01-01' }),
    contact1: tei('contact1', 1, { contactProg: '2026-03-12' }),
    other1: tei('other1', OTHER_GROUP, { tbProg: '2026-04-01', hivProg: '2026-02-01' }),
    noEnrollment: tei('noEnrollment', 2),
    alone: tei('alone', 2),
}
const nodes = Object.keys(instances).map(id => ({ id }))
const edges = [
    { from: 'case1', to: 'contact1', relationshipType: 'rt1' },
    { from: 'case1', to: 'other1', relationshipType: 'rt1' },
    { from: 'contact1', to: 'noEnrollment', relationshipType: 'rt2' },
]

describe('getNodeDates', () => {
    const dates = getNodeDates(nodes, edges, instances, teTemplates)

    it("uses the enrollment date in the node's program", () => {
        expect(dates.case1).toBe('2026-03-10')
        expect(dates.contact1).toBe('2026-03-12')
    })

    it('uses the earliest enrollment for other programs', () => {
        expect(dates.other1).toBe('2026-02-01')
    })

    it('gives TEIs without enrollment the date of the earliest linked TEI', () => {
        expect(dates.noEnrollment).toBe('2026-03-12')
        expect(dates.alone).toBeUndefined()
    })
})

describe('steps', () => {
    it('adds days across months', () => {
        expect(addDays('2026-01-30', 3)).toBe('2026-02-02')
    })

    it('uses days, weeks or months depending on the range', () => {
        expect(getStepDays('2026-01-01', '2026-03-01')).toBe(1)
        expect(getStepDays('2026-01-01', '2026-12-31')).toBe(7)
        expect(getStepDays('2023-01-01', '2026-01-01')).toBe(30)
    })

    it('goes from the first to the last date, ending on the last', () => {
        expect(getTimelineSteps({ a: '2026-01-01', b: '2026-01-03', c: undefined })).toEqual([
            '2026-01-01',
            '2026-01-02',
            '2026-01-03',
        ])
        const weekly = getTimelineSteps({ a: '2026-01-01', b: '2026-06-03' })
        expect(weekly[1]).toBe('2026-01-08')
        expect(weekly[weekly.length - 1]).toBe('2026-06-03')
        expect(getTimelineSteps({})).toEqual([])
    })

    it('finds the step where a date appears', () => {
        const steps = ['2026-01-01', '2026-01-08', '2026-01-15']
        expect(findStepIndex(steps, '2026-01-03')).toBe(1)
        expect(findStepIndex(steps, '2026-01-08')).toBe(1)
        expect(findStepIndex(steps, '2027-01-01')).toBe(2)
    })
})

describe('visible TEIs', () => {
    const dates = { a: '2026-01-01', b: '2026-01-05', c: undefined }

    it('shows TEIs dated on or before the slider, and undated ones', () => {
        expect([...getVisibleIds(dates, '2026-01-04')].sort()).toEqual(['a', 'c'])
        expect([...getVisibleIds(dates, '2026-01-05')].sort()).toEqual(['a', 'b', 'c'])
    })

    it('counts shown TEIs per group and edges with both ends shown', () => {
        const { stats, edgeStats } = getVisibleStats(nodes, edges, instances, new Set(['case1', 'contact1', 'other1']))
        expect(stats).toEqual({ 0: 1, 1: 1, [OTHER_GROUP]: 1 })
        expect(edgeStats).toEqual({ rt1: 2 })
    })
})
