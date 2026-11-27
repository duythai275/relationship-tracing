// Small metadata set shared by the tests: Case and Contact programs on the
// Person type, linked by "Case -> Contact" and a TE-only "Person -> Person" type
export const person = { id: 'personType1', displayName: 'Person' }

export const caseProgram = {
    id: 'caseProgra1',
    displayName: 'Case',
    trackedEntityType: person,
    relatedProgram: { id: 'contactProg' },
}
export const contactProgram = {
    id: 'contactProg',
    displayName: 'Contact',
    trackedEntityType: person,
}

const tei = (program, trackedEntityType = person) => ({
    relationshipEntity: 'TRACKED_ENTITY_INSTANCE',
    trackedEntityType,
    ...(program && { program: { id: program.id, displayName: program.displayName } }),
})

export const caseToContact = {
    id: 'rtCaseCont1',
    name: 'Case to contact',
    fromConstraint: tei(caseProgram),
    toConstraint: tei(contactProgram),
}
export const personToPerson = {
    id: 'rtPersPers1',
    name: 'Person to person',
    fromConstraint: tei(),
    toConstraint: tei(),
}
export const teiToEvent = {
    id: 'rtTeiEvent1',
    name: 'TEI to event',
    fromConstraint: tei(caseProgram),
    toConstraint: { relationshipEntity: 'PROGRAM_STAGE_INSTANCE' },
}

const byId = items => Object.fromEntries(items.map(item => [item.id, item]))

export const meta = {
    relationshipTypesInv: byId([caseToContact, personToPerson, teiToEvent]),
    programById: byId([caseProgram, contactProgram]),
}
