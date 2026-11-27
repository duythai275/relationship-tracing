import {
    trackedEntityTypes,
    relationshipTypesQuery,
    programsQuery,
} from './queries'

const byId = items =>
    items.reduce((acc, item) => {
        acc[item.id] = item
        return acc
    }, {})

// Metadata needed to build a configuration: tracked entity types,
// relationship types and programs, as lists and indexed by id
export const loadConfigMeta = async engine => {
    const [tes, rts, ps] = await Promise.all([
        engine.query(trackedEntityTypes),
        engine.query(relationshipTypesQuery),
        engine.query(programsQuery),
    ])
    return {
        ...tes.tes,
        ...rts.rts,
        ...ps.ps,
        trackedEntityTypesInv: byId(tes.tes.trackedEntityTypes),
        relationshipTypesInv: byId(rts.rts.relationshipTypes),
        programById: byId(ps.ps.programs),
    }
}
