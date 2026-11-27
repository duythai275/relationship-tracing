/* Timeline: each drawn TEI gets a date (its enrollment date), the slider moves
 * through the dates in steps, and a TEI is shown once the slider reaches its
 * date. Dates are YYYY-MM-DD strings, so they compare as text. */

import { OTHER_GROUP } from '../../data/lookup'
import { countTei } from '../graph/stats'

const dayMs = 24 * 60 * 60 * 1000

// '2026-10-12' -> 'Oct 12, 2026' (in the user's locale)
export const formatDate = date =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
    })

export const addDays = (date, days) =>
    new Date(Date.parse(`${date}T00:00:00Z`) + days * dayMs).toISOString().slice(0, 10)

export const daysBetween = (start, end) =>
    Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / dayMs)

const earliest = dates => dates.filter(Boolean).sort()[0]

// Date of each node: the enrollment date in its template's program. TEIs in
// OTHER_GROUP or in a template without program use their earliest enrollment.
// TEIs without any enrollment date take the earliest date of the TEIs they
// are linked to; if none of those has a date either, they have none and are
// always shown.
export const getNodeDates = (nodes, edges, instances, teTemplates) => {
    const dates = {}
    nodes.forEach(({ id }) => {
        const tei = instances[id]
        const program = tei.group === OTHER_GROUP ? undefined : teTemplates[tei.group]?.program
        dates[id] = program
            ? tei.enrolledAt[program] || earliest(Object.values(tei.enrolledAt))
            : earliest(Object.values(tei.enrolledAt))
    })

    const linked = {}
    edges.forEach(({ from, to }) => {
        ;(linked[from] = linked[from] || []).push(to)
        ;(linked[to] = linked[to] || []).push(from)
    })
    const undated = nodes.filter(({ id }) => !dates[id])
    const fromNeighbours = {}
    undated.forEach(({ id }) => {
        fromNeighbours[id] = earliest((linked[id] || []).map(other => dates[other]))
    })
    Object.assign(dates, fromNeighbours)
    return dates
}

// Step length: a day for up to ~3 months, a week up to 2 years, else ~a month
export const getStepDays = (start, end) => {
    const days = daysBetween(start, end)
    return days <= 92 ? 1 : days <= 731 ? 7 : 30
}

// Slider positions from the earliest to the latest date. The last step is
// always the latest date, so the end of the slider shows every TEI.
export const getTimelineSteps = dates => {
    const sorted = Object.values(dates).filter(Boolean).sort()
    if (!sorted.length) {
        return []
    }
    const start = sorted[0]
    const end = sorted[sorted.length - 1]
    const stepDays = getStepDays(start, end)
    const steps = []
    for (let date = start; date < end; date = addDays(date, stepDays)) {
        steps.push(date)
    }
    steps.push(end)
    return steps
}

// Ids shown at `date`: dated on or before it, or without a date
export const getVisibleIds = (dates, date) =>
    new Set(Object.keys(dates).filter(id => !dates[id] || dates[id] <= date))

// First step on or after `date` (the step where a TEI with that date appears)
export const findStepIndex = (steps, date) => {
    const index = steps.findIndex(step => step >= date)
    return index === -1 ? steps.length - 1 : index
}

// Legend counts for the shown TEIs: TEIs per group and edges per type
export const getVisibleStats = (nodes, edges, instances, visibleIds) => {
    const stats = {}
    nodes.forEach(({ id }) => {
        if (visibleIds.has(id)) {
            countTei(stats, instances[id])
        }
    })
    const edgeStats = {}
    edges.forEach(({ from, to, relationshipType }) => {
        if (visibleIds.has(from) && visibleIds.has(to)) {
            edgeStats[relationshipType] = (edgeStats[relationshipType] || 0) + 1
        }
    })
    return { stats, edgeStats }
}
