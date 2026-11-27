import { OTHER_GROUP } from '../../data/lookup';
import { getTraceLayout } from './traceLayout';

export const otherGroupColor = '#9e9e9e'

// Period view: main program TEIs that match the filter get a thin dark ring;
// main program TEIs only drawn because they are related don't.
// Their counts are in stats under these keys.
export const inFilterBorderColor = '#212934'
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

// The traced TEI: thick red border with a glow, whatever its program color
export const tracedNodeColor = '#d32f2f'
const tracedNodeStyle = {
    borderWidth: 5,
    borderWidthSelected: 6,
    shadow: { enabled: true, color: 'rgba(211, 47, 47, 0.6)', size: 24, x: 0, y: 0 },
    font: { bold: true, size: 18 },
    // Fixed size, larger than the biggest other node (vis-network default max 30)
    scaling: { min: 45, max: 45 },
}

// Edge colors, one per selected relationship type, in the order the types
// were selected. Dark tones so edges stand out from the node colors.
export const edgePalette = ['#424242', '#1565c0', '#e65100', '#2e7d32', '#6a1b9a', '#5d4037']

export const getEdgeColors = relationshipTypeIds =>
    Object.fromEntries(relationshipTypeIds.map((id, i) => [id, edgePalette[i % edgePalette.length]]))

export const getGroupTemplate = (visualization, group) =>
    group === OTHER_GROUP ? undefined : visualization.teTemplates[group]

const getLabel = (tei, template) =>
    template?.useLabel
        ? template.labelAttributes
              .map(attribute => tei.attributes[attribute])
              .filter(Boolean)
              .join(' | ')
        : ''

// trace: { tei } in trace mode. Then every TEI -> TEI relationship type is
// drawn (types that are not selected get the next colors, in the order they
// are found), every TEI is shown and the traced TEI has a thick border.
export const createVisJsConfig = (visualization, { instances }, trace) => {
    const selectedRTs = new Set(visualization.selectedRTs)
    // Selected types first, so they keep the same colors as in the period view
    const edgeTypes = [...visualization.selectedRTs]
    const edgeStats = {}
    const drawnRelationships = new Set()
    const degree = {}
    const edges = []

    // One edge per selected relationship whose two ends were both fetched.
    // A relationship is listed on both of its TEIs, so skip it the second time.
    Object.values(instances).forEach(tei => {
        tei.relationships.forEach(rel => {
            const key = rel.id || `${rel.type}:${rel.from}:${rel.to}`
            if (
                (!trace && !selectedRTs.has(rel.type)) ||
                !instances[rel.from] ||
                !instances[rel.to] ||
                drawnRelationships.has(key)
            ) {
                return
            }
            drawnRelationships.add(key)
            if (!edgeTypes.includes(rel.type)) {
                edgeTypes.push(rel.type)
            }
            edges.push({
                id: key,
                relationshipType: rel.type,
                from: rel.from,
                to: rel.to,
                color: edgePalette[edgeTypes.indexOf(rel.type) % edgePalette.length],
                arrows: visualization.useBidirectionalArrows ? 'from,to' : 'to',
            })
            edgeStats[rel.type] = (edgeStats[rel.type] || 0) + 1
            degree[rel.from] = (degree[rel.from] || 0) + 1
            degree[rel.to] = (degree[rel.to] || 0) + 1
        })
    })

    const nodes = []
    const stats = {}
    Object.values(instances).forEach(tei => {
        const value = degree[tei.id] || 0
        if (!trace && visualization.hideUnrelatedInstances && !value) {
            return
        }
        const template = getGroupTemplate(visualization, tei.group)
        const traced = trace?.tei === tei.id
        nodes.push({
            id: tei.id,
            label: getLabel(tei, template),
            color: {
                background: template?.color || otherGroupColor,
                ...(tei.inFilter && { border: inFilterBorderColor }),
                ...(traced && { border: tracedNodeColor }),
            },
            // Node size: number of edges in and out
            value,
            shape: 'dot',
            ...(tei.inFilter && { borderWidth: 2.5, borderWidthSelected: 4 }),
            ...(traced && tracedNodeStyle),
        })
        countTei(stats, tei)
    })

    // Trace mode: fixed rings around the traced TEI. The period view is laid
    // out by vis-network's physics.
    let rings
    if (trace) {
        const layout = getTraceLayout(nodes.map(node => node.id), edges, trace.tei)
        nodes.forEach(node => Object.assign(node, layout.positions[node.id]))
        rings = layout.rings
    }

    return {
        nodes,
        edges,
        stats,
        edgeStats,
        edgeTypes,
        rings,
    }
}
