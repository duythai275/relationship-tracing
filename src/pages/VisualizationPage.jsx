import { Visualization } from "../visualization/Visualization.jsx"
import { useDataEngine } from "@dhis2/app-runtime"
import { useVisualization } from "../data/useDataStore.js"
import { useParams, useLocation, Redirect, useHistory } from "react-router-dom";
import { useDataQuery } from "@dhis2/app-runtime";
import { programsQuery } from "../data/queries";
import i18n from "../locales";
import { useMemo } from "react";

import { TopbarLayout, SidebarLayout } from '../shared/layouts'
import { VisualizationTopbar } from "../visualization/VisualizationTopbar.jsx";
import { VisualizationSidebar } from "../visualization/sidebar/VisualizationSidebar.jsx";
import { VisualizationFilters } from "../visualization/sidebar/VisualizationFilters.jsx";
import { Loader } from "../shared/Loader.jsx";
import { LinkButton } from "../shared/LinkButton.jsx";
import { isLegacyVisualization } from "../configuration/migrateVisualization";
import { parseQuery, parseTrace, stringifyQuery } from "../visualization/url";

const promptForDelete = (name) => 
    window.confirm(
        i18n.t(
            'Are you sure you want to delete the visualization "{{ name }}"?  This cannot be undone.', 
            { name }
        )
    )

export const VisualizationPage = () => {
    const { search } = useLocation()
    const history = useHistory()
    const { id } = useParams();
    const engine = useDataEngine()
    const [visualization, {remove}, vizLoading] = useVisualization(id)
    const { loading: programsLoading, error, data } = useDataQuery(programsQuery)

    // The URL is the single source of truth for parameters, so browser
    // back/forward updates the graph. Memoized on the query string so
    // Visualization only refetches when the dates actually change.
    const parameters = useMemo(() => parseQuery(search), [search])
    const trace = useMemo(() => parseTrace(search), [search])

    // New period filters leave trace mode
    const updateParameters = parameters => {
        history.push(stringifyQuery(parameters))
    }
    // Keeps the current number of hops when tracing another TEI from the card
    const startTrace = (tei, hops = trace?.hops) => {
        history.push(stringifyQuery(parameters, { tei, hops }))
    }
    const exitTrace = () => {
        history.push(stringifyQuery(parameters))
    }


    if (vizLoading || programsLoading) {
        return <Loader message={i18n.t('Loading visualization...')} />
    }

    if (!id || !visualization) {
        return <Redirect to="/"/>
    }

    if (error) {
        return <div>{i18n.t('An error occurred!')}</div>
    }

    const programs = data.ps.programs;

    // Old configs that could not be converted, or have no main program
    const needsEditing =
        isLegacyVisualization(visualization) ||
        !programs.some(program => program.id === visualization.teTemplates?.[0]?.program)

    const onDelete = () => {
        if (promptForDelete(visualization.name)) {
            remove()
        }
    }

    return <>
        <TopbarLayout>
            <VisualizationTopbar id={id} name={visualization.name} onDelete={onDelete}/>
            <SidebarLayout>
                {<VisualizationSidebar
                    parameters={parameters}
                    setParameters={updateParameters}
                    trace={trace}
                    onTrace={startTrace}
                    onExitTrace={exitTrace}
                />}
                <div className="visualization-canvas-inner">
                    {needsEditing ? (
                        <div className="visualization-hero">
                            <p>{i18n.t('This visualization has no main program. Edit it and select a main program to continue.')}</p>
                            <LinkButton primary to={`/visualization/${id}/edit`}>{i18n.t('Edit')}</LinkButton>
                        </div>
                    ) : parameters || trace ? (
                        <Visualization
                            engine={engine}
                            visualization={visualization}
                            programs={programs}
                            parameters={parameters}
                            trace={trace}
                            onTrace={startTrace}
                            onExitTrace={exitTrace}
                        />
                    ) : <div className="visualization-hero">
                        <VisualizationFilters onSubmit={updateParameters} />
                    </div>}
                </div>
            </SidebarLayout>
        </TopbarLayout>
    </>
}