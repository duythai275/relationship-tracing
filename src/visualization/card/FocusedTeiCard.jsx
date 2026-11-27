import React from 'react'
import { createPortal } from 'react-dom'
import { useDataEngine } from '@dhis2/app-runtime'
import i18n from '../../locales'
import { getGroupTemplate } from '../graph/createVisJsConfig'
import { describeTei, getTeiProgram } from '../describeTei'
import { teiCardSlotId } from '../sidebar/VisualizationSidebar.jsx'
import { TEICard } from './TEICard.jsx'
import { useTeiCardDetails } from './useTeiCardDetails'
import { getConnections, getListAttributes, getReportValues } from './cardContent'

// The card of the focused TEI, rendered into the sidebar slot.
// focus: { id, cluster }. visibleIds: TEIs shown by the timeline, if open.
export const FocusedTeiCard = ({
    focus, tei, graphConfig, visualization, programs, relationshipTypeById, visibleIds, isTraced,
    onSelect, onShowDetails, onZoom, onTrace,
}) => {
    const engine = useDataEngine()
    const details = useTeiCardDetails(engine, tei.id, getTeiProgram(tei, visualization))

    const slot = document.getElementById(teiCardSlotId)
    const node = graphConfig.nodes.find(node => node.id === tei.id)
    if (!slot || !node) {
        return null
    }

    const { program, role } = describeTei(tei, visualization, programs)
    const templateProgram = getGroupTemplate(visualization, tei.group)?.program
    const programName = id => programs.find(p => p.id === id)?.displayName || id
    // Template program: its date only; otherwise every program with its date
    const enrollments = templateProgram
        ? tei.enrolledAt[templateProgram] ? [{ date: tei.enrolledAt[templateProgram] }] : []
        : Object.entries(tei.enrolledAt).map(([id, date]) => ({ program: programName(id), date }))
    const labels = { yes: i18n.t('Yes'), no: i18n.t('No') }
    const labelById = Object.fromEntries(graphConfig.nodes.map(n => [n.id, n.label]))
    const connections = getConnections(graphConfig.edges, tei.id, relationshipTypeById, visibleIds)
        .map(connection => ({ ...connection, label: labelById[connection.id] || connection.id }))
    const { loading, error, programMeta, events } = details

    return createPortal(
        <TEICard
            id={tei.id}
            label={node.label || tei.id}
            color={node.color.background}
            program={program}
            role={role}
            enrollments={enrollments}
            detailsLoading={loading}
            detailsError={!!error}
            attributes={programMeta ? getListAttributes(programMeta, tei.attributes, labels) : []}
            report={programMeta && events ? getReportValues(programMeta, events, labels) : null}
            connections={connections}
            clusterSize={focus.cluster.size}
            onSelectConnection={onSelect}
            onShowDetails={onShowDetails}
            onZoom={onZoom}
            onTrace={isTraced ? undefined : onTrace}
        />,
        slot
    )
}
