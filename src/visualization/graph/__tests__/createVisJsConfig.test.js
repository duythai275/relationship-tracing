import {
    createVisJsConfig,
    edgePalette,
    getEdgeColors,
    inFilterBorderColor,
    IN_FILTER,
    otherGroupColor,
    OUTSIDE_FILTER,
    tracedNodeColor,
} from '../createVisJsConfig'
import { OTHER_GROUP } from '../../../data/lookup'

const r1 = { id: 'r1', type: 'rt1', from: 'case1', to: 'contact1' }
const instances = {
    case1: {
        id: 'case1', group: 0, attributes: { name: 'Ana', code: 'C1' },
        relationships: [r1, { id: 'r2', type: 'unselected', from: 'case1', to: 'other1' }],
    },
    // The same relationship is listed on both TEIs
    contact1: { id: 'contact1', group: 1, attributes: {}, relationships: [r1] },
    other1: { id: 'other1', group: OTHER_GROUP, attributes: {}, relationships: [] },
}
const visualization = {
    selectedRTs: ['rt1'],
    hideUnrelatedInstances: false,
    useBidirectionalArrows: false,
    teTemplates: [
        { color: 'red', useLabel: true, labelAttributes: ['name', 'code'] },
        { color: 'blue', useLabel: false, labelAttributes: [] },
    ],
}

describe('createVisJsConfig', () => {
    it('draws each selected relationship once', () => {
        const { edges } = createVisJsConfig(visualization, { instances })
        expect(edges).toEqual([expect.objectContaining({ id: 'r1', from: 'case1', to: 'contact1', arrows: 'to' })])
    })

    it('colors and counts edges with one relationship type', () => {
        const { edges, edgeStats } = createVisJsConfig(visualization, { instances })
        expect(edges[0].color).toBe(edgePalette[0])
        expect(edgeStats).toEqual({ rt1: 1 })
    })

    it('colors edges by relationship type with several types', () => {
        const { edges, edgeStats } = createVisJsConfig(
            { ...visualization, selectedRTs: ['unselected', 'rt1'] },
            { instances }
        )
        const byId = Object.fromEntries(edges.map(edge => [edge.id, edge]))
        expect(byId.r1.color).toBe(edgePalette[1])
        expect(byId.r2.color).toBe(edgePalette[0])
        expect(edgeStats).toEqual({ rt1: 1, unselected: 1 })
    })

    it('colors, labels and sizes nodes by group and degree', () => {
        const { nodes, stats } = createVisJsConfig(visualization, { instances })
        const byId = Object.fromEntries(nodes.map(node => [node.id, node]))
        expect(byId.case1).toMatchObject({ label: 'Ana | C1', value: 1, color: { background: 'red' } })
        expect(byId.contact1).toMatchObject({ label: '', value: 1, color: { background: 'blue' } })
        expect(byId.other1.color.background).toBe(otherGroupColor)
        expect(stats).toEqual({ 0: 1, 1: 1, [OTHER_GROUP]: 1 })
    })

    it('draws every type and every TEI in trace mode, selected types first', () => {
        const trace = { tei: 'case1' }
        const { edges, edgeTypes, nodes } = createVisJsConfig(
            { ...visualization, hideUnrelatedInstances: true },
            { instances: { ...instances, lonely: { id: 'lonely', group: 0, attributes: {}, relationships: [] } } },
            trace
        )
        const byId = Object.fromEntries(edges.map(edge => [edge.id, edge]))
        expect(edgeTypes).toEqual(['rt1', 'unselected'])
        expect(byId.r1.color).toBe(edgePalette[0])
        expect(byId.r2.color).toBe(edgePalette[1])
        expect(nodes.map(node => node.id)).toContain('lonely')
        const traced = nodes.find(node => node.id === 'case1')
        expect(traced).toMatchObject({ borderWidth: 5, color: { border: tracedNodeColor } })
        expect(traced.shadow.enabled).toBe(true)
        expect(nodes.find(node => node.id === 'contact1').shadow).toBeUndefined()
    })

    it('lays out a trace by date when asked, keeping labels plain', () => {
        const dated = {
            case1: { ...instances.case1, enrolledAt: { p0: '2026-03-01' } },
            contact1: { ...instances.contact1, enrolledAt: { p1: '2026-03-08' } },
            other1: { ...instances.other1, enrolledAt: {} },
        }
        const viz = {
            ...visualization,
            teTemplates: [{ ...visualization.teTemplates[0], program: 'p0' }, { ...visualization.teTemplates[1], program: 'p1' }],
        }
        const config = createVisJsConfig(viz, { instances: dated }, { tei: 'case1' }, 'timeline')
        const byId = Object.fromEntries(config.nodes.map(node => [node.id, node]))
        expect(config.rings).toBeUndefined()
        expect(config.timelineAxis.start).toBe('2026-03-01')
        expect(byId.case1).toMatchObject({ x: 0, y: 0, timelineDate: '2026-03-01', label: 'Ana | C1' })
        expect(byId.contact1.x).toBeGreaterThan(0)
        expect(config.edges[0].smooth).toMatchObject({ type: 'cubicBezier', forceDirection: 'horizontal' })
    })

    it('uses rings in trace mode by default', () => {
        const config = createVisJsConfig(visualization, { instances }, { tei: 'case1' })
        expect(config.rings.length).toBeGreaterThan(0)
        expect(config.timelineAxis).toBeUndefined()
    })

    it('rings main program TEIs in the filter and counts both kinds', () => {
        const { nodes, stats } = createVisJsConfig(visualization, {
            instances: {
                ...instances,
                case1: { ...instances.case1, inFilter: true },
                case2: { id: 'case2', group: 0, inFilter: false, attributes: {}, relationships: [] },
            },
        })
        const byId = Object.fromEntries(nodes.map(node => [node.id, node]))
        expect(byId.case1).toMatchObject({ borderWidth: 2.5, color: { border: inFilterBorderColor } })
        expect(byId.case2.borderWidth).toBeUndefined()
        expect(stats).toMatchObject({ 0: 2, [IN_FILTER]: 1, [OUTSIDE_FILTER]: 1 })
    })

    it('hides instances without relationships when asked', () => {
        const { nodes } = createVisJsConfig({ ...visualization, hideUnrelatedInstances: true }, { instances })
        expect(nodes.map(node => node.id)).toEqual(['case1', 'contact1'])
    })

    it('uses arrows on both ends for bidirectional types', () => {
        const { edges } = createVisJsConfig({ ...visualization, useBidirectionalArrows: true }, { instances })
        expect(edges[0].arrows).toBe('from,to')
    })
})

describe('getEdgeColors', () => {
    it('repeats the palette after the last color', () => {
        const ids = edgePalette.map((_, i) => `rt${i}`).concat('extra')
        expect(getEdgeColors(ids).extra).toBe(edgePalette[0])
    })
})
