/* "Main program only" in trace mode: keeps the main program TEIs and the
 * traced TEI, plus the TEIs that link them. Each main program TEI keeps its
 * shortest path back to the traced TEI, so a case linked to another case
 * through a contact still shows that contact and the chain doesn't break.
 * Branches with only related or other-program TEIs are left out. */

// instances: { [id]: tei } as loaded by fetchTraceData. Returns the kept
// instances in the same shape.
export const keepMainProgramChain = (instances, rootId) => {
    if (!instances[rootId]) {
        return instances
    }
    const neighbours = {}
    Object.values(instances).forEach(tei => {
        tei.relationships.forEach(({ from, to }) => {
            if (instances[from] && instances[to] && from !== to) {
                ;(neighbours[from] = neighbours[from] || new Set()).add(to)
                ;(neighbours[to] = neighbours[to] || new Set()).add(from)
            }
        })
    })

    // Breadth-first from the traced TEI: each TEI's parent is the TEI it was
    // reached from, on a shortest path
    const parent = { [rootId]: null }
    const queue = [rootId]
    while (queue.length) {
        const id = queue.shift()
        ;(neighbours[id] || []).forEach(other => {
            if (!(other in parent)) {
                parent[other] = id
                queue.push(other)
            }
        })
    }

    const kept = new Set([rootId])
    Object.keys(parent).forEach(id => {
        if (instances[id].group !== 0) {
            return
        }
        for (let step = id; step !== null && !kept.has(step); step = parent[step]) {
            kept.add(step)
        }
    })
    return Object.fromEntries([...kept].map(id => [id, instances[id]]))
}
