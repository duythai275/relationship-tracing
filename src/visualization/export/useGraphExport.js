import i18n from '../../locales'
import { getLegendItems } from '../legend/legendItems'
import { describeTei } from '../describeTei'
import {
    buildRelationshipRows,
    buildTeiRows,
    downloadCSV,
    downloadPNG,
    exportFileName,
} from './exportGraph'

// Export actions for the Export menu. getCanvas returns the graph's canvas.
export const useGraphExport = ({
    visualization, programs, parameters, trace, graphConfig, instances,
    legendStats, relationshipTypeNames, attributeNames, getCanvas,
}) => {
    const fileName = (suffix, extension) => trace
        ? exportFileName(visualization.name, {}, `trace_${trace.tei}_${suffix}`, extension)
        : exportFileName(visualization.name, parameters, suffix, extension)

    const exportPNG = () => {
        const canvas = getCanvas()
        if (canvas) {
            const legendItems = getLegendItems({
                visualization,
                stats: legendStats.stats,
                edgeStats: legendStats.edgeStats,
                edgeTypes: graphConfig.edgeTypes,
                relationshipTypeNames,
            })
            downloadPNG(canvas, legendItems, fileName('graph', 'png'))
        }
    }

    const exportTeis = () => downloadCSV(
        buildTeiRows({
            nodes: graphConfig.nodes,
            edges: graphConfig.edges,
            instances,
            attributeNames,
            describe: tei => describeTei(tei, visualization, programs),
            headers: {
                tei: i18n.t('TEI ID'),
                program: i18n.t('Program'),
                role: i18n.t('Role'),
                relationships: i18n.t('Relationships'),
                cluster: i18n.t('Cluster'),
                clusterSize: i18n.t('Cluster size'),
            },
        }),
        fileName('teis', 'csv')
    )

    const exportRelationships = () => downloadCSV(
        buildRelationshipRows({
            nodes: graphConfig.nodes,
            edges: graphConfig.edges,
            relationshipTypeNames,
            headers: {
                relationship: i18n.t('Relationship ID'),
                type: i18n.t('Relationship type'),
                fromId: i18n.t('From TEI ID'),
                fromLabel: i18n.t('From label'),
                toId: i18n.t('To TEI ID'),
                toLabel: i18n.t('To label'),
            },
        }),
        fileName('relationships', 'csv')
    )

    return { exportPNG, exportTeis, exportRelationships }
}
