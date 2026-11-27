import { useEffect, useState } from "react"
import { Tab, TabBar } from "@dhis2/ui"
import { Sidebar } from "../../shared/layouts"
import { VisualizationFilters } from "./VisualizationFilters.jsx"
import { TraceForm } from "./TraceForm.jsx"
import i18n from "../../locales"
import "./Sidebar.css"

// The card of the focused TEI is rendered into this element by Visualization
export const teiCardSlotId = 'tei-card-slot'

// Two tabs, one form at a time: Period (dates + org unit) and Trace (TEI UID).
// The open tab follows the mode in the URL. Opening Period leaves trace mode;
// opening Trace only shows the form, the graph changes when Trace is clicked.
export const VisualizationSidebar = ({ parameters, setParameters, trace, onTrace, onExitTrace, side }) => {
    const [tab, setTab] = useState(trace ? 'trace' : 'period')

    useEffect(() => {
        setTab(trace ? 'trace' : 'period')
    }, [trace])

    const openPeriod = () => {
        setTab('period')
        if (trace) {
            onExitTrace()
        }
    }

    return (
        <Sidebar side={side} collapsible={false} className="flex flex-col visualization-sidebar">
            <TabBar fixed>
                <Tab selected={tab === 'period'} onClick={openPeriod}>
                    {i18n.t('Period')}
                </Tab>
                <Tab selected={tab === 'trace'} onClick={() => setTab('trace')}>
                    {i18n.t('Trace')}
                </Tab>
            </TabBar>
            <div className="visualization-sidebar-content">
                {tab === 'trace' ? (
                    <TraceForm key={trace?.tei} trace={trace} onTrace={onTrace} />
                ) : parameters ? (
                    <VisualizationFilters key={JSON.stringify(parameters)} parameters={parameters} onSubmit={setParameters} />
                ) : (
                    <span className="visualization-sidebar-text">
                        {i18n.t('Select a date range and an organisation unit, then click Update to begin')}
                    </span>
                )}
                <div id={teiCardSlotId} />
            </div>
        </Sidebar>
    )
}
