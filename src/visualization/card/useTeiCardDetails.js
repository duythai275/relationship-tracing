import { useEffect, useState } from 'react'
import { programCardMetaQuery, teiEventsQuery } from '../../data/queries'

// Program settings rarely change: load them once per program and session
const programMetaCache = {}
const loadProgramMeta = (engine, id) => {
    if (!programMetaCache[id]) {
        programMetaCache[id] = engine
            .query(programCardMetaQuery, { variables: { id } })
            .then(({ program }) => program)
            .catch(error => {
                delete programMetaCache[id]
                throw error
            })
    }
    return programMetaCache[id]
}

// Program settings and events of the focused TEI in `programId`, for the
// card. Returns { loading, programMeta, events, error }.
export const useTeiCardDetails = (engine, teiId, programId) => {
    const [state, setState] = useState({ loading: true })

    useEffect(() => {
        if (!teiId || !programId) {
            setState({ loading: false })
            return
        }
        let cancelled = false
        setState({ loading: true })
        Promise.all([
            loadProgramMeta(engine, programId),
            engine.query(teiEventsQuery, { variables: { tei: teiId, program: programId } }),
        ])
            .then(([programMeta, { events }]) => {
                if (!cancelled) {
                    // The list key is `events` (2.41+); older responses used `instances`
                    setState({ loading: false, programMeta, events: events.events || events.instances || [] })
                }
            })
            .catch(error => !cancelled && setState({ loading: false, error }))
        return () => {
            cancelled = true
        }
    }, [engine, teiId, programId])

    return state
}
