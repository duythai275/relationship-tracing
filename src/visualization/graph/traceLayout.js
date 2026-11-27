/* Radial tree layout: one TEI in the centre, the TEIs one hop away on the
 * first ring, two hops away on the second, and so on. Each TEI gets a slice
 * of the circle sized to the number of TEIs reached through it, and the TEIs
 * it leads to are placed inside that slice, so branches don't cross. Used for
 * trace mode and for each cluster of the period view. */

// Minimum arc length between two nodes on a ring, and between two rings
export const nodeSpacing = 60
export const ringGap = 220

// Smallest angle between two neighbours on a ring (angles in radians)
const minGap = angles => {
    if (angles.length < 2) {
        return 2 * Math.PI
    }
    const sorted = [...angles].sort((a, b) => a - b)
    let gap = 2 * Math.PI - (sorted[sorted.length - 1] - sorted[0])
    for (let i = 1; i < sorted.length; i++) {
        gap = Math.min(gap, sorted[i] - sorted[i - 1])
    }
    return gap
}

// options: { ringGap, nodeSpacing } to override the defaults.
// Returns { positions: { [id]: { x, y } }, rings: [{ level, radius, unreached }] }
export const getTraceLayout = (nodeIds, edges, rootId, options = {}) => {
    const gap = options.ringGap ?? ringGap
    const spacing = options.nodeSpacing ?? nodeSpacing

    const neighbours = Object.fromEntries(nodeIds.map(id => [id, []]))
    edges.forEach(({ from, to }) => {
        if (neighbours[from] && neighbours[to] && from !== to) {
            neighbours[from].push(to)
            neighbours[to].push(from)
        }
    })

    const positions = {}
    const rings = []
    if (!neighbours[rootId]) {
        return { positions, rings }
    }

    // Breadth-first tree: each TEI hangs under the first TEI that reached it
    const children = { [rootId]: [] }
    const levels = [[rootId]]
    for (;;) {
        const next = []
        levels[levels.length - 1].forEach(id => {
            neighbours[id].forEach(neighbour => {
                if (!children[neighbour]) {
                    children[neighbour] = []
                    children[id].push(neighbour)
                    next.push(neighbour)
                }
            })
        })
        if (!next.length) {
            break
        }
        levels.push(next)
    }

    // Weight: number of outermost TEIs reached through a TEI (1 for a leaf)
    const weight = {}
    for (let level = levels.length - 1; level >= 0; level--) {
        levels[level].forEach(id => {
            weight[id] = children[id].length
                ? children[id].reduce((sum, child) => sum + weight[child], 0)
                : 1
        })
    }

    // Slices: the root has the whole circle, turned so its first branch is
    // centred at the top; each TEI splits its slice between its children by weight
    const first = children[rootId][0]
    const firstSpan = first ? (2 * Math.PI * weight[first]) / weight[rootId] : 0
    const slice = { [rootId]: { start: -Math.PI / 2 - firstSpan / 2, span: 2 * Math.PI } }
    const angle = {}
    levels.forEach(ids => {
        ids.forEach(id => {
            let start = slice[id].start
            children[id].forEach(child => {
                const span = (slice[id].span * weight[child]) / weight[id]
                slice[child] = { start, span }
                angle[child] = start + span / 2
                start += span
            })
        })
    })

    // Ring radius: at least `gap` outside the previous ring, and large enough
    // that the closest two TEIs on it are `spacing` apart
    positions[rootId] = { x: 0, y: 0 }
    let radius = 0
    const placeRing = (ids, angleOf) => {
        radius = Math.max(radius + gap, spacing / minGap(ids.map(angleOf)))
        ids.forEach(id => {
            const a = angleOf(id)
            positions[id] = { x: radius * Math.cos(a), y: radius * Math.sin(a) }
        })
        rings.push({ level: rings.length + 1, radius })
    }
    levels.slice(1).forEach(ids => placeRing(ids, id => angle[id]))

    // TEIs not connected to the centre by a drawn edge: evenly on an outer ring
    const unreached = nodeIds.filter(id => !children[id])
    if (unreached.length) {
        const index = Object.fromEntries(unreached.map((id, i) => [id, i]))
        placeRing(unreached, id => (2 * Math.PI * index[id]) / unreached.length - Math.PI / 2)
        rings[rings.length - 1].unreached = true
    }

    return { positions, rings }
}
