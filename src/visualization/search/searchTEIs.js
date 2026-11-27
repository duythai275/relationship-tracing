// Case-insensitive "contains" search over all attribute values of the TEIs
// drawn in the graph. Returns the first `limit` matches and the total count;
// each match keeps the first attribute that matched.
export const minQueryLength = 2

export const searchTEIs = (instances, nodeIds, query, limit = 20) => {
    const needle = query.trim().toLowerCase()
    if (needle.length < minQueryLength) {
        return { matches: [], total: 0 }
    }
    const matches = []
    let total = 0
    nodeIds.forEach(id => {
        const tei = instances[id]
        if (!tei) {
            return
        }
        const hit = Object.entries(tei.attributes).find(([, value]) =>
            String(value).toLowerCase().includes(needle)
        )
        if (!hit) {
            return
        }
        total++
        if (matches.length < limit) {
            matches.push({ id, attribute: hit[0], value: hit[1] })
        }
    })
    return { matches, total }
}

// Attribute id -> display name, from the programs' attributes
export const getAttributeNames = programs => {
    const names = {}
    programs.forEach(program => {
        ;(program.programTrackedEntityAttributes || []).forEach(({ trackedEntityAttribute }) => {
            if (trackedEntityAttribute) {
                names[trackedEntityAttribute.id] = trackedEntityAttribute.displayName
            }
        })
    })
    return names
}
