import { mainProgramTEIQuery, teiQueryMaxSize } from './queries';
import { normalizeTEIList } from './normalizeTEI';
import { collectMissingIds, getPassesWithTypes, lookupIds, maxGraphSize } from './lookup';

// Period view: the main program's TEIs enrolled in the date range in the org
// unit (and below), plus the TEIs one selected relationship away from them.
export const fetchPeriodData = async (engine, visualization, { startDate, endDate, orgUnit }) => {
    const { teTemplates, selectedRTs } = visualization

    // 1. Main program TEIs, filtered by enrollment date and org unit
    const mainResponse = await engine.query(mainProgramTEIQuery, {
        variables: {
            program: teTemplates[0].program,
            orgUnit,
            startDate,
            // Include enrollments made during the end date itself
            endDate: endDate && `${endDate}T23:59:59.999`,
        },
    })
    const main = normalizeTEIList(mainResponse.teis)

    const instances = {}
    // inFilter: true for main program TEIs that match the date range and org
    // unit, false for main program TEIs only drawn because they are related
    main.instances.forEach(tei => {
        instances[tei.id] = { ...tei, group: 0, inFilter: true }
    })

    const result = {
        instances,
        mainCount: main.instances.length,
        mainTotal: main.total ?? main.instances.length,
        overflown: main.total !== undefined
            ? main.total > main.instances.length
            : main.instances.length >= teiQueryMaxSize,
        missingCount: 0,
        tooLarge: false,
    }

    // 2. Related TEIs, one hop away from the main program TEIs
    let remaining = collectMissingIds(instances, selectedRTs)

    const requestedCount = main.instances.length + remaining.length
    if (requestedCount > maxGraphSize) {
        return { ...result, tooLarge: true, requestedCount }
    }

    remaining = await lookupIds(
        engine,
        remaining,
        getPassesWithTypes(teTemplates, visualization.selectedTEs || []),
        instances
    )

    Object.values(instances).forEach(tei => {
        if (tei.group === 0 && !tei.inFilter) {
            tei.inFilter = false
        }
    })

    result.missingCount = remaining.length
    return result
}
