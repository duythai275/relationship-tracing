import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDataEngine } from '@dhis2/app-runtime';
import { Checkbox, SegmentedControl } from '@dhis2/ui';
import i18n from '../locales';
import "./Visualization.css";
import { Loader } from '../shared/Loader.jsx';
import { useRelationshipTypes } from '../data/useRelationshipTypes';
import { useGraphData } from './graph/useGraphData';
import { createVisJsConfig } from './graph/createVisJsConfig';
import { getCluster } from './graph/clusters';
import { keepMainProgramChain } from './graph/mainProgramChain';
import { NetworkGraph } from './graph/NetworkGraph.jsx';
import { getTeiProgram } from './describeTei';
import { VisualizationAlerts } from './VisualizationAlerts.jsx';
import { GraphSearch } from './search/GraphSearch.jsx';
import { getAttributeNames } from './search/searchTEIs';
import { useTimeline } from './timeline/useTimeline';
import { TimelineButton } from './timeline/TimelineButton.jsx';
import { TimelineBar } from './timeline/TimelineBar.jsx';
import { ExportMenu } from './export/ExportMenu.jsx';
import { useGraphExport } from './export/useGraphExport';
import Legend from './legend/Legend.jsx';
import { FocusedTeiCard } from './card/FocusedTeiCard.jsx';
import { TEIDetailsModal } from './card/TEIDetailsModal.jsx';

// The graph with its overlays (search, timeline, export, legend, alerts) and
// the focused TEI's card in the sidebar.
// trace: { tei, hops } in trace mode, which ignores `parameters`.
export const Visualization = ({ visualization, programs, parameters, trace, onTrace, onExitTrace }) => {
    const engine = useDataEngine()
    const { data: loadedData, error } = useGraphData(engine, visualization, parameters, trace)
    // Trace mode: only the main program TEIs and the TEIs linking them
    const [mainProgramOnly, setMainProgramOnly] = useState(false)
    const data = useMemo(
        () => trace && mainProgramOnly && loadedData?.instances
            ? { ...loadedData, instances: keepMainProgramChain(loadedData.instances, trace.tei) }
            : loadedData,
        [loadedData, trace, mainProgramOnly]
    )
    const relationshipTypes = useRelationshipTypes()
    const attributeNames = useMemo(() => getAttributeNames(programs), [programs])

    const [focusedId, setFocusedId] = useState(undefined)
    const [zoomRequest, setZoomRequest] = useState(undefined)
    const [detailsTei, setDetailsTei] = useState(undefined)
    // Trace mode layout: 'rings' (by relationship level) or 'timeline' (by date)
    const [traceLayout, setTraceLayout] = useState('rings')
    // The nodes whose layout is finished; the timeline waits for it
    const [layoutDoneFor, setLayoutDoneFor] = useState(undefined)
    const getCanvas = useRef(undefined)

    const graphConfig = useMemo(
        () => data && !data.tooLarge && !data.rootNotFound && createVisJsConfig(visualization, data, trace, traceLayout),
        [visualization, data, trace, traceLayout]
    )
    const drawn = !!graphConfig && graphConfig.nodes.length > 0
    const layoutReady = !!graphConfig && layoutDoneFor === graphConfig.nodes
    const timeline = useTimeline(graphConfig, data?.instances, visualization.teTemplates)
    const { visibleIds, legendStats } = timeline

    // New data: clear the focus, or focus the traced TEI
    useEffect(() => {
        setZoomRequest(undefined)
        setFocusedId(trace && data && !data.rootNotFound ? trace.tei : undefined)
    }, [data, trace])

    // The focused node and every node connected to it
    const focus = useMemo(
        () => focusedId && graphConfig
            ? { id: focusedId, cluster: getCluster(graphConfig.edges, focusedId) }
            : undefined,
        [focusedId, graphConfig]
    )

    // Esc clears the focus, unless it is meant for the details popup or an input
    useEffect(() => {
        const onKeyDown = event => {
            if (event.key === 'Escape' && !detailsTei && !event.target.closest?.('input, textarea')) {
                setFocusedId(undefined)
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [detailsTei])

    // A TEI hidden by the timeline loses the focus
    useEffect(() => {
        if (visibleIds && focusedId && !visibleIds.has(focusedId)) {
            setFocusedId(undefined)
        }
    }, [visibleIds, focusedId])

    // Focus a TEI and zoom to it (search result, card connection)
    const selectTei = id => {
        timeline.reveal(id)
        setFocusedId(id)
        setZoomRequest({ ids: [id] })
    }

    const exports = useGraphExport({
        visualization,
        programs,
        parameters,
        trace,
        graphConfig,
        instances: data?.instances,
        legendStats,
        relationshipTypeNames: relationshipTypes.names,
        attributeNames,
        getCanvas: () => getCanvas.current?.(),
    })

    const focusedTei = focus && data.instances[focus.id]
    const mainProgramName = programs.find(
        program => program.id === visualization.teTemplates[0].program
    )?.displayName

    return <>
        {detailsTei && (
            <TEIDetailsModal te={detailsTei} programs={programs} onClose={() => setDetailsTei(undefined)} />
        )}
        {!data && !error && <Loader message={i18n.t('Downloading data...')} />}
        {drawn && <>
            <NetworkGraph
                onNodeClick={id => setFocusedId(id || undefined)}
                focus={focus}
                zoomRequest={zoomRequest}
                canvasRef={getCanvas}
                visibleIds={visibleIds}
                currentDate={timeline.active ? timeline.steps[timeline.index] : undefined}
                onLayoutDone={setLayoutDoneFor}
                {...graphConfig}
            />
            <GraphSearch
                instances={data.instances}
                nodes={graphConfig.nodes}
                attributeNames={attributeNames}
                onSelect={selectTei}
            />
            <div className={trace ? 'graph-tools graph-tools-trace' : 'graph-tools'}>
                <div className="graph-tools-row">
                    {trace && (
                        <SegmentedControl
                            ariaLabel={i18n.t('Trace layout')}
                            options={[
                                { label: i18n.t('Rings'), value: 'rings' },
                                { label: i18n.t('By date'), value: 'timeline' },
                            ]}
                            selected={traceLayout}
                            onChange={({ value }) => setTraceLayout(value)}
                        />
                    )}
                    <TimelineButton timeline={timeline} layoutReady={layoutReady} />
                    <ExportMenu
                        onExportPNG={exports.exportPNG}
                        onExportTeis={exports.exportTeis}
                        onExportRelationships={exports.exportRelationships}
                    />
                </div>
                {trace && (
                    <div
                        className="graph-tools-checkbox"
                        title={i18n.t('Show only main program TEIs, and the TEIs that link them')}
                    >
                        <Checkbox
                            dense
                            label={i18n.t('Main program only')}
                            checked={mainProgramOnly}
                            onChange={({ checked }) => setMainProgramOnly(checked)}
                        />
                    </div>
                )}
            </div>
            {timeline.active && (
                <TimelineBar
                    steps={timeline.steps}
                    index={timeline.index}
                    onIndexChange={timeline.setIndex}
                    shownCount={visibleIds.size}
                    totalCount={graphConfig.nodes.length}
                    onClose={timeline.close}
                />
            )}
            <Legend
                visualization={visualization}
                programs={programs}
                stats={legendStats.stats}
                edgeStats={legendStats.edgeStats}
                edgeTypes={graphConfig.edgeTypes}
                relationshipTypeNames={relationshipTypes.names}
            />
        </>}
        {focusedTei && (
            <FocusedTeiCard
                focus={focus}
                tei={focusedTei}
                graphConfig={graphConfig}
                visualization={visualization}
                programs={programs}
                relationshipTypeById={relationshipTypes.byId}
                visibleIds={visibleIds}
                isTraced={focus.id === trace?.tei}
                onSelect={selectTei}
                onShowDetails={() => setDetailsTei({
                    id: focusedTei.id,
                    program: getTeiProgram(focusedTei, visualization),
                })}
                onZoom={() => setZoomRequest({ ids: [...focus.cluster] })}
                onTrace={() => onTrace(focus.id)}
            />
        )}
        <VisualizationAlerts
            data={data}
            error={error}
            graphConfig={graphConfig}
            empty={!!graphConfig && !drawn}
            trace={trace}
            canGoBack={!!parameters}
            mainProgramName={mainProgramName}
            onExitTrace={onExitTrace}
        />
    </>
}
