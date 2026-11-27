import { isMainProgramValid, isValidConfiguration, stageCount, validateStage } from '../validation'
import { caseProgram, caseToContact, contactProgram, meta, teiToEvent } from '../__fixtures__/metadata'

const config = {
    name: 'Cases',
    selectedRTs: [caseToContact.id],
    teTemplates: [
        { name: 'Case', program: caseProgram.id },
        { name: 'Contact', program: contactProgram.id },
    ],
}

describe('validation', () => {
    it('accepts a complete configuration', () => {
        expect(isValidConfiguration(config, meta)).toBe(true)
    })

    it('checks one stage at a time', () => {
        expect(validateStage({ ...config, name: '' }, meta, 0)).toBe(false)
        expect(validateStage({ ...config, selectedRTs: [] }, meta, 1)).toBe(false)
        expect(validateStage(config, meta, stageCount)).toBe(false)
    })

    it('needs a main program linked by a selected TEI relationship type', () => {
        expect(isMainProgramValid(config, meta)).toBe(true)
        expect(isMainProgramValid({ ...config, selectedRTs: [teiToEvent.id] }, meta)).toBe(false)
        expect(isMainProgramValid({ ...config, teTemplates: [{ name: 'x', program: null }] }, meta)).toBe(false)
    })

    it('needs a name on every template', () => {
        const unnamed = { ...config, teTemplates: [config.teTemplates[0], { name: '', program: contactProgram.id }] }
        expect(isValidConfiguration(unnamed, meta)).toBe(false)
    })
})
