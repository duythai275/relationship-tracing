// Tracker API responses and a fake data engine for the data tests

export const rel = (id, type, from, to) => ({
    relationship: id,
    relationshipType: type,
    from: { trackedEntity: { trackedEntity: from } },
    to: { trackedEntity: { trackedEntity: to } },
})

export const apiTei = (id, programs, relationships = []) => ({
    trackedEntity: id,
    attributes: [],
    enrollments: programs.map(program => ({ program })),
    relationships,
})

// Fake engine: the main query returns `main`, ID queries return the
// TEIs of `byScope[program or type]` that were asked for
export const fakeEngine = (main, byScope) => {
    const calls = []
    return {
        calls,
        query: async (query, { variables }) => {
            calls.push(variables)
            if (!variables.ids) {
                return { teis: main }
            }
            const scope = variables.program || variables.trackedEntityType
            const found = (byScope[scope] || []).filter(t => variables.ids.includes(t.trackedEntity))
            return { teis: { trackedEntities: found } }
        },
    }
}

export const visualization = {
    selectedRTs: ['rt1'],
    teTemplates: [
        { id: 0, program: 'caseProg', te: 'person' },
        { id: 1, program: 'contactProg', te: 'person' },
    ],
}
export const parameters = { startDate: '2026-01-01', endDate: '2026-01-31', orgUnit: 'ou1' }
