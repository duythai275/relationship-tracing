import { useState, useEffect, useCallback } from 'react'
import { useDataEngine } from '@dhis2/app-runtime'
import uuid4 from 'uuid4'
import { loadConfigMeta } from './configMeta'
import {
    canSaveMigration,
    isLegacyVisualization,
    migrateVisualization,
} from '../configuration/migrateVisualization'

const NAMESPACE = 'CONTACT_TRACING_APP'

// Converts visualizations saved in the pre-1.0.0 format. A complete conversion
// is written back, so it only happens once; an incomplete one (the user can't
// read some of its metadata) is only used in memory.
// Metadata is only loaded when needed.
const migrateLegacy = async (engine, visualizations) => {
    if (!visualizations.some(isLegacyVisualization)) {
        return visualizations
    }
    let meta
    try {
        meta = await loadConfigMeta(engine)
    } catch {
        return visualizations
    }
    return Promise.all(
        visualizations.map(async visualization => {
            if (!isLegacyVisualization(visualization)) {
                return visualization
            }
            const migrated = migrateVisualization(visualization, meta)
            if (!canSaveMigration(visualization, migrated, meta)) {
                return migrated
            }
            try {
                await engine.mutate({
                    resource: `dataStore/${NAMESPACE}/${visualization.id}`,
                    type: 'replace',
                    data: migrated,
                })
            } catch {
                // Not allowed to save (e.g. sharing): still show the migrated version
            }
            return migrated
        })
    )
}

// Replaces useSavedObjectList from @dhis2/app-service-datastore.
// Returns [visualizations, { add, update }, loading]
export const useVisualizationList = () => {
    const engine = useDataEngine()
    const [visualizations, setVisualizations] = useState([])
    const [loading, setLoading] = useState(true)

    const fetchAll = useCallback(async () => {
        setLoading(true)
        let keys = []
        try {
            const result = await engine.query({
                keys: { resource: `dataStore/${NAMESPACE}` },
            })
            keys = result.keys ?? []
        } catch {
            // Namespace doesn't exist yet (no saved visualizations)
            setVisualizations([])
            setLoading(false)
            return
        }

        if (!keys.length) {
            setVisualizations([])
            setLoading(false)
            return
        }

        const objects = await Promise.all(
            keys.map(key =>
                engine
                    .query({ viz: { resource: `dataStore/${NAMESPACE}/${key}` } })
                    .then(({ viz }) => ({ ...viz, id: key }))
                    .catch(() => null)
            )
        )
        setVisualizations(await migrateLegacy(engine, objects.filter(Boolean)))
        setLoading(false)
    }, [engine])

    useEffect(() => { fetchAll() }, [fetchAll])

    const add = useCallback(async visualization => {
        const id = uuid4()
        const newViz = { ...visualization, id }
        await engine.mutate({
            resource: `dataStore/${NAMESPACE}/${id}`,
            type: 'create',
            data: newViz,
        })
        setVisualizations(prev => [...prev, newViz])
        return { id }
    }, [engine])

    const update = useCallback(async (id, visualization) => {
        const updatedViz = { ...visualization, id }
        await engine.mutate({
            resource: `dataStore/${NAMESPACE}/${id}`,
            type: 'replace',
            data: updatedViz,
        })
        setVisualizations(prev => prev.map(v => v.id === id ? updatedViz : v))
    }, [engine])

    return [visualizations, { add, update }, loading]
}

// Replaces useSavedObject from @dhis2/app-service-datastore.
// Returns [visualization, { remove }, loading]
// visualization is undefined while loading, null if not found.
export const useVisualization = id => {
    const engine = useDataEngine()
    const [visualization, setVisualization] = useState(undefined)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!id) {
            setVisualization(null)
            setLoading(false)
            return
        }
        // Ignore the response for an id that was replaced by a newer one
        let cancelled = false
        setVisualization(undefined)
        setLoading(true)
        engine
            .query({ viz: { resource: `dataStore/${NAMESPACE}/${id}` } })
            .then(({ viz }) => migrateLegacy(engine, [{ ...viz, id }]))
            .then(([viz]) => {
                if (cancelled) return
                setVisualization(viz)
                setLoading(false)
            })
            .catch(() => {
                if (cancelled) return
                setVisualization(null)
                setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [engine, id])

    const remove = useCallback(async () => {
        await engine.mutate({
            resource: `dataStore/${NAMESPACE}/${id}`,
            type: 'delete',
        })
        setVisualization(null)
    }, [engine, id])

    return [visualization, { remove }, loading]
}
