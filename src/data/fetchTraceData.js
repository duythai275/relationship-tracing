import { collectMissingIds, getPassesWithTypes, lookupIds, maxGraphSize } from './lookup';

// TEIs connected to `teiId`, following all TEI -> TEI relationship types
// level by level, up to `maxLevels` (Infinity: until no new TEI is found).
// No date or org unit filter. Stops before a level that would make the graph
// larger than maxGraphSize (`truncated`). `hasMore`: TEIs exist beyond the
// last level fetched.
export const fetchTraceData = async (engine, visualization, teiId, trackedEntityTypeIds, maxLevels = Infinity) => {
    const passes = getPassesWithTypes(visualization.teTemplates, trackedEntityTypeIds)
    const instances = {}
    const notFound = new Set()
    let frontier = [teiId]
    let levels = -1
    let truncated = false

    while (frontier.length && levels < maxLevels) {
        if (Object.keys(instances).length + frontier.length > maxGraphSize) {
            truncated = true
            break
        }
        const remaining = await lookupIds(engine, frontier, passes, instances)
        remaining.forEach(id => notFound.add(id))
        if (!instances[teiId]) {
            return { instances, rootNotFound: true }
        }
        levels++
        frontier = collectMissingIds(instances, null, notFound)
    }

    return {
        instances,
        levels,
        truncated,
        hasMore: frontier.length > 0,
        missingCount: notFound.size,
        tooLarge: false,
        overflown: false,
    }
}
