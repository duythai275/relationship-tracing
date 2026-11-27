import { useEffect, useMemo, useState } from 'react'
import {
    findStepIndex,
    getNodeDates,
    getTimelineSteps,
    getVisibleIds,
    getVisibleStats,
} from './timeline'

// Timeline state for a drawn graph. Closes when new data is loaded (not when
// only the layout changes).
// visibleIds is undefined while the timeline is closed (everything shown);
// legendStats are the legend counts of what is shown.
export const useTimeline = (graphConfig, instances, teTemplates) => {
    const [open, setOpen] = useState(false)
    const [index, setIndex] = useState(0)

    useEffect(() => {
        setOpen(false)
    }, [instances])

    const nodeDates = useMemo(
        () => graphConfig ? getNodeDates(graphConfig.nodes, graphConfig.edges, instances, teTemplates) : {},
        [graphConfig, instances, teTemplates]
    )
    const steps = useMemo(() => getTimelineSteps(nodeDates), [nodeDates])
    const active = open && steps.length > 0
    const visibleIds = useMemo(
        () => active ? getVisibleIds(nodeDates, steps[index]) : undefined,
        [active, nodeDates, steps, index]
    )
    const legendStats = useMemo(
        () => graphConfig && visibleIds
            ? getVisibleStats(graphConfig.nodes, graphConfig.edges, instances, visibleIds)
            : graphConfig && { stats: graphConfig.stats, edgeStats: graphConfig.edgeStats },
        [graphConfig, instances, visibleIds]
    )

    return {
        steps,
        index,
        setIndex,
        active,
        visibleIds,
        legendStats,
        // Opens at the end, so nothing disappears at once
        open: () => {
            setIndex(steps.length - 1)
            setOpen(true)
        },
        close: () => setOpen(false),
        // Moves the slider to a TEI's date if the TEI is not shown yet
        reveal: id => {
            if (visibleIds && !visibleIds.has(id)) {
                setIndex(findStepIndex(steps, nodeDates[id]))
            }
        },
    }
}
