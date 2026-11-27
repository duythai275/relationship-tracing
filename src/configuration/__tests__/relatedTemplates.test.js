import {
    buildTemplates,
    getMainProgramOptions,
    getRelatedTargets,
    isTeiToTeiType,
} from '../relatedTemplates'
import {
    caseProgram,
    caseToContact,
    contactProgram,
    meta,
    personToPerson,
    teiToEvent,
} from '../__fixtures__/metadata'

const { relationshipTypesInv, programById } = meta

describe('isTeiToTeiType', () => {
    it('accepts only types with tracked entities on both sides', () => {
        expect(isTeiToTeiType(caseToContact)).toBe(true)
        expect(isTeiToTeiType(teiToEvent)).toBe(false)
    })
})

describe('getMainProgramOptions', () => {
    it('lists programs linked by a selected type', () => {
        const options = getMainProgramOptions(
            [caseToContact.id],
            relationshipTypesInv,
            [caseProgram, contactProgram]
        )
        expect(options.map(p => p.id)).toEqual([caseProgram.id, contactProgram.id])
    })

    it('ignores types with an event side', () => {
        expect(
            getMainProgramOptions([teiToEvent.id], relationshipTypesInv, [caseProgram])
        ).toEqual([])
    })
})

describe('getRelatedTargets', () => {
    it('finds the program on the other side of a selected type', () => {
        const targets = getRelatedTargets(caseProgram, [caseToContact.id], relationshipTypesInv, programById)
        expect(targets).toEqual([
            expect.objectContaining({ key: contactProgram.id, program: contactProgram.id, rtIds: [caseToContact.id] }),
        ])
    })

    it('works from the "to" side too', () => {
        const targets = getRelatedTargets(contactProgram, [caseToContact.id], relationshipTypesInv, programById)
        expect(targets.map(t => t.key)).toEqual([caseProgram.id])
    })

    it('uses relatedProgram when a constraint has only a tracked entity type', () => {
        const targets = getRelatedTargets(caseProgram, [personToPerson.id], relationshipTypesInv, programById)
        expect(targets.map(t => t.key)).toEqual([contactProgram.id])
    })

    it('falls back to the tracked entity type without relatedProgram', () => {
        const targets = getRelatedTargets(contactProgram, [personToPerson.id], relationshipTypesInv, programById)
        expect(targets).toEqual([
            expect.objectContaining({ key: 'te:personType1', program: null, te: 'personType1' }),
        ])
    })

    it('merges types that lead to the same program', () => {
        const targets = getRelatedTargets(
            caseProgram,
            [caseToContact.id, personToPerson.id],
            relationshipTypesInv,
            programById
        )
        expect(targets).toHaveLength(1)
        expect(targets[0].rtIds).toEqual([caseToContact.id, personToPerson.id])
    })
})

describe('buildTemplates', () => {
    const main = { id: 0, name: 'Case', program: caseProgram.id }
    const targets = [{ key: contactProgram.id, program: contactProgram.id, te: 'personType1', displayName: 'Contact' }]

    it('creates a template for each target after the main one', () => {
        const templates = buildTemplates(main, targets)
        expect(templates.map(t => [t.id, t.name, t.program])).toEqual([
            [0, 'Case', caseProgram.id],
            [1, 'Contact', contactProgram.id],
        ])
    })

    it('keeps customizations of an existing template', () => {
        const previous = [main, { id: 5, name: 'My contacts', color: 'green', program: contactProgram.id }]
        const [, related] = buildTemplates(main, targets, previous)
        expect(related).toMatchObject({ id: 1, name: 'My contacts', color: 'green' })
    })
})
