import React from 'react'
import { AlertBar } from '@dhis2/ui'
import i18n from '../locales'
import { maxGraphSize } from '../data/lookup'

const TraceStatus = ({ data, graphConfig, trace, canGoBack, onExitTrace }) => {
    const name = graphConfig.nodes.find(node => node.id === trace.tei)?.label || trace.tei
    const number = graphConfig.nodes.length
    const options = { name, number, levels: data.levels, interpolation: { escapeValue: false } }
    return (
        <AlertBar
            permanent
            icon
            actions={[{
                label: canGoBack ? i18n.t('Back to period view') : i18n.t('Stop tracing'),
                onClick: onExitTrace,
            }]}
        >
            {data.levels === 0
                ? i18n.t('Tracing {{name}}, no connected TEIs found', options)
                : data.levels === 1
                    ? i18n.t('Tracing {{name}}, {{number}} TEIs over 1 level of relationships', options)
                    : i18n.t('Tracing {{name}}, {{number}} TEIs over {{levels}} levels of relationships', options)}
            {data.hasMore && !data.truncated && ` ${i18n.t('Some relationships go beyond the last level.')}`}
        </AlertBar>
    )
}

// Status and warning bars at the bottom of the graph
export const VisualizationAlerts = ({
    data, error, graphConfig, empty, trace, canGoBack, mainProgramName, onExitTrace,
}) => (
    <div className="alert-bar-container">
        {error && (
            <AlertBar permanent critical icon>
                {i18n.t('Could not load data. {{message}}', { message: error.message || '', interpolation: { escapeValue: false } })}
            </AlertBar>
        )}
        {trace && graphConfig && (
            <TraceStatus data={data} graphConfig={graphConfig} trace={trace} canGoBack={canGoBack} onExitTrace={onExitTrace} />
        )}
        {data?.truncated && (
            <AlertBar permanent critical icon>
                {i18n.t('Stopped after {{levels}} levels, the next level would make the graph larger than {{max}} TEIs.', {
                    levels: data.levels,
                    max: maxGraphSize,
                })}
            </AlertBar>
        )}
        {data?.rootNotFound && (
            <AlertBar permanent critical icon>
                {i18n.t('TEI {{id}} was not found, or you do not have access to it.', { id: trace.tei })}
            </AlertBar>
        )}
        {data?.tooLarge && (
            <AlertBar permanent critical icon>
                {i18n.t('Too many instances to draw ({{number}}). Select a shorter date range or a smaller organisation unit.', { number: data.requestedCount })}
            </AlertBar>
        )}
        {data?.overflown && (
            <AlertBar permanent critical icon>
                {i18n.t('Showing {{shown}} of {{total}} instances in {{program}}. Select a shorter date range or a smaller organisation unit.', {
                    shown: data.mainCount,
                    total: data.mainTotal,
                    program: mainProgramName,
                    interpolation: { escapeValue: false },
                })}
            </AlertBar>
        )}
        {data?.missingCount > 0 && (
            <AlertBar permanent icon>
                {i18n.t('{{number}} related instances could not be loaded, for example because you do not have access to them.', { number: data.missingCount })}
            </AlertBar>
        )}
        {empty && (
            <AlertBar permanent icon>{i18n.t('No relationships found for the selected enrollment period and organisation unit.')}</AlertBar>
        )}
    </div>
)
