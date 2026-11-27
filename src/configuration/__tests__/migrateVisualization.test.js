import { canSaveMigration, isLegacyVisualization, migrateVisualization } from '../migrateVisualization'
import { caseProgram, caseToContact, contactProgram, meta, teiToEvent } from '../__fixtures__/metadata'

// A config saved by 0.9.x: contacts listed first, cases on the "from" side
const legacy = {
    id: 'viz1',
    name: 'Old viz',
    selectedRTs: [caseToContact.id, teiToEvent.id],
    selectedTEs: ['personType1'],
    teTemplates: [
        { id: 0, name: 'Contacts', color: 'blue', program: contactProgram.id, te: 'personType1',
          useLabel: true, labelAttributes: ['name'], genderAttribute: {}, genderMaleMatch: '' },
        { id: 1, name: 'Cases', color: 'red', program: caseProgram.id, te: 'personType1',
          useLabel: false, labelAttributes: [], genderAttribute: {}, genderMaleMatch: '' },
    ],
    relationshipTemplates: { [caseToContact.id]: { from: '1', to: '0' } },
    hideUnrelatedInstances: true,
    useBidirectionalArrows: false,
}

describe('isLegacyVisualization', () => {
    it('detects the old relationshipTemplates field', () => {
        expect(isLegacyVisualization(legacy)).toBe(true)
        expect(isLegacyVisualization({ teTemplates: [] })).toBe(false)
    })
})

describe('migrateVisualization', () => {
    const migrated = migrateVisualization(legacy, meta)

    it('removes old fields and keeps only TEI to TEI types', () => {
        expect(isLegacyVisualization(migrated)).toBe(false)
        expect(migrated.selectedRTs).toEqual([caseToContact.id])
        migrated.teTemplates.forEach(template => {
            expect(template).not.toHaveProperty('genderAttribute')
        })
    })

    it('uses the "from" side template as the main program', () => {
        expect(migrated.teTemplates[0]).toMatchObject({ id: 0, name: 'Cases', color: 'red', program: caseProgram.id })
    })

    it('keeps the customizations of the related program', () => {
        expect(migrated.teTemplates).toHaveLength(2)
        expect(migrated.teTemplates[1]).toMatchObject({
            id: 1, name: 'Contacts', color: 'blue', program: contactProgram.id, labelAttributes: ['name'],
        })
    })

    it('keeps the other settings', () => {
        expect(migrated).toMatchObject({ id: 'viz1', name: 'Old viz', hideUnrelatedInstances: true })
    })

    it('leaves the main program empty when no template is linked', () => {
        const result = migrateVisualization({ ...legacy, selectedRTs: [teiToEvent.id] }, meta)
        expect(result.teTemplates).toHaveLength(1)
        expect(result.teTemplates[0].program).toBeUndefined()
        expect(isLegacyVisualization(result)).toBe(false)
    })
})

describe('canSaveMigration', () => {
    it('allows saving a complete conversion', () => {
        expect(canSaveMigration(legacy, migrateVisualization(legacy, meta), meta)).toBe(true)
    })

    it('refuses when a selected relationship type is not visible', () => {
        const hidden = { ...legacy, selectedRTs: [...legacy.selectedRTs, 'rtHidden001'] }
        expect(canSaveMigration(hidden, migrateVisualization(hidden, meta), meta)).toBe(false)
    })

    it('refuses when a template program is not visible', () => {
        const hidden = {
            ...legacy,
            teTemplates: [...legacy.teTemplates, { id: 2, name: 'TB', program: 'tbProgram01' }],
        }
        expect(canSaveMigration(hidden, migrateVisualization(hidden, meta), meta)).toBe(false)
    })

    it('refuses when no main program was found', () => {
        const noMain = { ...legacy, selectedRTs: [teiToEvent.id] }
        expect(canSaveMigration(noMain, migrateVisualization(noMain, meta), meta)).toBe(false)
    })
})
