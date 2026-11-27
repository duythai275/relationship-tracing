import { useEffect, useState } from 'react'
import { fetchPeriodData } from '../../data/fetchPeriodData'
import { fetchTraceData } from '../../data/fetchTraceData'
import { trackedEntityTypeIdsQuery } from '../../data/queries'
import { maxTraceLevels } from '../url'

// Loads the graph data: the period view, or trace mode when `trace` is set
// (`parameters` is then ignored). Returns { data, error }; both are undefined
// while loading. Results of a request replaced by a newer one are ignored.
export const useGraphData = (engine, visualization, parameters, trace) => {
    const [state, setState] = useState({})

    useEffect(() => {
        let cancelled = false
        setState({})
        const request = trace
            ? engine.query(trackedEntityTypeIdsQuery).then(({ tes }) =>
                fetchTraceData(
                    engine,
                    visualization,
                    trace.tei,
                    tes.trackedEntityTypes.map(te => te.id),
                    maxTraceLevels(trace.hops)
                ))
            : fetchPeriodData(engine, visualization, parameters)
        request
            .then(data => !cancelled && setState({ data }))
            .catch(error => !cancelled && setState({ error }))
        return () => {
            cancelled = true
        }
    }, [engine, visualization, parameters, trace])

    return state
}
