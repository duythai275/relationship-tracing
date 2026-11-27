/* Converts tracker API responses into the shape used by the graph code. */

// Relationship ends that are not tracked entities (events, enrollments) become null
const teiIdOf = end => end?.trackedEntity?.trackedEntity || null

// Earliest enrollment date (YYYY-MM-DD) per program
const getEnrolledAt = enrollments => {
    const dates = {}
    enrollments.forEach(({ program, enrolledAt }) => {
        const date = enrolledAt?.slice(0, 10)
        if (program && date && (!dates[program] || date < dates[program])) {
            dates[program] = date
        }
    })
    return dates
}

export const normalizeTEI = tei => ({
    id: tei.trackedEntity,
    attributes: (tei.attributes || []).reduce((acc, { attribute, value }) => {
        acc[attribute] = value
        return acc
    }, {}),
    enrollments: (tei.enrollments || []).map(enrollment => enrollment.program),
    enrolledAt: getEnrolledAt(tei.enrollments || []),
    relationships: (tei.relationships || []).map(rel => ({
        id: rel.relationship,
        type: rel.relationshipType,
        from: teiIdOf(rel.from),
        to: teiIdOf(rel.to),
    })),
})

// Returns { instances, total } from a trackedEntities list response.
// total is only present when the query used totalPages=true.
export const normalizeTEIList = response => ({
    instances: (response?.trackedEntities || []).map(normalizeTEI),
    total: response?.pager?.total ?? response?.total,
})
