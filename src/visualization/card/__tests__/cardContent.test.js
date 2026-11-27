import { findFirstEvent, formatValue, getConnections, getListAttributes, getReportValues } from '../cardContent'

const sex = { id: 'sex', displayName: 'Sex', valueType: 'TEXT', optionSet: { options: [{ code: 'F', displayName: 'Female' }] } }
const programMeta = {
    programTrackedEntityAttributes: [
        { displayInList: true, trackedEntityAttribute: { id: 'name', displayName: 'Name', valueType: 'TEXT' } },
        { displayInList: true, trackedEntityAttribute: sex },
        { displayInList: false, trackedEntityAttribute: { id: 'phone', displayName: 'Phone' } },
        { displayInList: true, trackedEntityAttribute: { id: 'empty', displayName: 'Empty' } },
    ],
    programStages: [
        {
            id: 'lab', displayName: 'Lab', repeatable: false,
            programStageDataElements: [
                { displayInReports: true, dataElement: { id: 'result', displayName: 'Result', valueType: 'BOOLEAN' } },
                { displayInReports: false, dataElement: { id: 'hidden', displayName: 'Hidden' } },
                { displayInReports: true, dataElement: { id: 'sampled', displayName: 'Sampled', valueType: 'DATE' } },
            ],
        },
        { id: 'followUp', displayName: 'Follow-up', repeatable: true, programStageDataElements: [] },
    ],
}

describe('formatValue', () => {
    it('shows option names, Yes/No and dates', () => {
        expect(formatValue('F', sex)).toBe('Female')
        expect(formatValue('true', { valueType: 'BOOLEAN' })).toBe('Yes')
        expect(formatValue('2026-03-01T00:00:00.000', { valueType: 'DATE' })).toBe('2026-03-01')
        expect(formatValue(undefined)).toBe('')
    })
})

describe('getListAttributes', () => {
    it('keeps "Display in list" attributes that have a value, in program order', () => {
        expect(getListAttributes(programMeta, { name: 'Ana', sex: 'F', phone: '090' })).toEqual([
            { id: 'name', name: 'Name', value: 'Ana' },
            { id: 'sex', name: 'Sex', value: 'Female' },
        ])
    })
})

describe('getReportValues', () => {
    const lab = { programStage: 'lab', occurredAt: '2026-03-02T09:00:00', status: 'COMPLETED', dataValues: [
        { dataElement: 'result', value: 'true' },
        { dataElement: 'hidden', value: 'x' },
        { dataElement: 'sampled', value: '2026-03-01' },
    ] }

    it('shows "Display in reports" values of the first event', () => {
        const followUp = { programStage: 'followUp', occurredAt: '2026-03-10', dataValues: [] }
        const scheduled = { programStage: 'followUp', status: 'SCHEDULE', occurredAt: '2026-01-01' }
        expect(getReportValues(programMeta, [followUp, scheduled, lab])).toEqual({
            stageName: 'Lab',
            date: '2026-03-02',
            values: [
                { id: 'result', name: 'Result', value: 'Yes' },
                { id: 'sampled', name: 'Sampled', value: '2026-03-01' },
            ],
        })
    })

    it('shows nothing when the first event is in a repeatable stage', () => {
        const followUp = { programStage: 'followUp', occurredAt: '2026-02-01', dataValues: [] }
        expect(getReportValues(programMeta, [lab, followUp])).toBeNull()
    })

    it('shows nothing without events', () => {
        expect(getReportValues(programMeta, [])).toBeNull()
        expect(findFirstEvent([])).toBeUndefined()
    })
})

describe('getConnections', () => {
    const edges = [
        { id: 'r1', from: 'ana', to: 'binh', relationshipType: 'contact', color: 'c1' },
        { id: 'r2', from: 'chi', to: 'ana', relationshipType: 'contact', color: 'c1' },
        { id: 'r3', from: 'ana', to: 'dung', relationshipType: 'household', color: 'c2' },
        { id: 'r4', from: 'x', to: 'y', relationshipType: 'contact', color: 'c1' },
    ]
    const types = {
        contact: { name: 'Contact', fromToName: 'Has contact', toFromName: 'Contact of' },
        household: { name: 'Household' },
    }

    it('names the relationship from the TEI side', () => {
        expect(getConnections(edges, 'ana', types)).toEqual([
            { id: 'binh', edgeId: 'r1', color: 'c1', text: 'Has contact' },
            { id: 'chi', edgeId: 'r2', color: 'c1', text: 'Contact of' },
            { id: 'dung', edgeId: 'r3', color: 'c2', text: 'Household' },
        ])
    })

    it('leaves out TEIs hidden by the timeline', () => {
        expect(getConnections(edges, 'ana', types, new Set(['ana', 'chi'])).map(c => c.id)).toEqual(['chi'])
    })
})
