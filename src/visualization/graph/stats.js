// Period view: main program TEIs that match the filter get a thin dark ring;
// main program TEIs only drawn because they are related don't.
// Their counts are in stats under these keys.
export const IN_FILTER = 'mainInFilter'
export const OUTSIDE_FILTER = 'mainOutsideFilter'

// Adds a TEI to the legend counts (graph and timeline)
export const countTei = (stats, tei) => {
    stats[tei.group] = (stats[tei.group] || 0) + 1
    if (tei.inFilter !== undefined) {
        const key = tei.inFilter ? IN_FILTER : OUTSIDE_FILTER
        stats[key] = (stats[key] || 0) + 1
    }
}
