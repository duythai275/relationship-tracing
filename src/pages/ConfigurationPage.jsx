import { useCallback, useState } from "react";
import { useParams, useHistory, useLocation, Redirect } from "react-router-dom";
import { useDataEngine } from "@dhis2/app-runtime";
import { AlertBar } from "@dhis2/ui";
import i18n from "../locales";

import { useVisualizationList } from "../data/useDataStore.js"
import { ConfigurationEditor } from "../configuration/ConfigurationEditor.jsx";
import { Loader } from "../shared/Loader.jsx";

export const ConfigurationPage = () => {
    const engine = useDataEngine()
    const { id } = useParams()
    const history = useHistory()
    // Filters of the graph the user came from, passed back after saving
    const { search } = useLocation()
    const [visualizations, { add, update }, loading] = useVisualizationList()
    const [savedId, setSavedId] = useState(undefined)
    const [saveError, setSaveError] = useState(undefined)

    const onSave = useCallback(async newVisualization => {
        setSaveError(undefined)
        try {
            if (id) {
                await update(id, newVisualization)
                setSavedId(id)
            } else {
                const result = await add(newVisualization)
                setSavedId(result.id)
            }
        } catch (error) {
            setSaveError(error)
        }
    }, [id, update, add])

    const onCancel = useCallback(() => {
        history.goBack()
    }, [history])

    if (savedId) {
        return <Redirect to={`/visualization/${savedId}${search}`} />
    }

    if (loading) {
        return <Loader message="Loading..." />
    }

    const visualization = id ? visualizations.find(vis => vis.id === id) : undefined

    if (id && !visualization) {
        return <Redirect to={`/new`} />
    }
    return <>
        <ConfigurationEditor engine={engine} visualization={visualization} onSave={onSave} onCancel={onCancel}/>
        {saveError && (
            <div className="config-alert">
                <AlertBar critical permanent onHidden={() => setSaveError(undefined)}>
                    {i18n.t('Could not save the visualization. {{message}}', {
                        message: saveError.message || '',
                        interpolation: { escapeValue: false },
                    })}
                </AlertBar>
            </div>
        )}
    </>
}