/* Timeline layout for trace mode: x is the TEI's date (enrollment date),
 * y is one row per TEI, earliest at the top. A chain A -> B -> C then reads
 * like a staircase from the top-left, and the first TEI is easy to spot. */

import { addDays, daysBetween } from '../timeline/timeline'

export const rowHeight = 90
// Width the date range is spread over, and the limits of the scale
const targetWidth = 1600
const minPxPerDay = 4
const maxPxPerDay = 60
// Grid line spacing in days; the smallest that leaves room for a label
const tickSteps = [1, 7, 14, 30, 91, 365]
const minTickSpacing = 90

// Order in which TEIs are reached from the traced TEI (breadth-first),
// used to order TEIs with the same date
const reachOrder = (nodeIds, edges, rootId) => {
    const neighbours = Object.fromEntries(nodeIds.map(id => [id, []]))
    edges.forEach(({ from, to }) => {
        if (neighbours[from] && neighbours[to]) {
            neighbours[from].push(to)
            neighbours[to].push(from)
        }
    })
    const order = {}
    const queue = neighbours[rootId] ? [rootId] : []
    if (queue.length) order[rootId] = 0
    while (queue.length) {
        const id = queue.shift()
        neighbours[id].forEach(other => {
            if (order[other] === undefined) {
                order[other] = Object.keys(order).length
                queue.push(other)
            }
        })
    }
    nodeIds.forEach(id => {
        if (order[id] === undefined) order[id] = Object.keys(order).length
    })
    return order
}

// dates: { [id]: 'YYYY-MM-DD' | undefined } (see timeline/getNodeDates).
// Returns { positions: { [id]: { x, y } }, dates, axis } or null when no TEI has a
// date. TEIs without a date are placed at the start of the axis.
// axis: { start, end, pxPerDay, rowHeight, rowCount, ticks: [{ x, date }], stepDays }
export const getTimelineLayout = (nodeIds, edges, rootId, dates) => {
    const sorted = nodeIds.map(id => dates[id]).filter(Boolean).sort()
    if (!sorted.length) {
        return null
    }
    const start = sorted[0]
    const end = sorted[sorted.length - 1]
    const range = daysBetween(start, end)
    const pxPerDay = Math.min(maxPxPerDay, Math.max(minPxPerDay, targetWidth / Math.max(range, 1)))
    const xOf = date => daysBetween(start, date) * pxPerDay

    const order = reachOrder(nodeIds, edges, rootId)
    const dateOf = id => dates[id] || start
    const rows = [...nodeIds].sort((a, b) =>
        dateOf(a) < dateOf(b) ? -1 : dateOf(a) > dateOf(b) ? 1 : order[a] - order[b]
    )
    const positions = {}
    rows.forEach((id, row) => {
        positions[id] = { x: xOf(dateOf(id)), y: row * rowHeight }
    })

    const stepDays = tickSteps.find(step => step * pxPerDay >= minTickSpacing) || tickSteps[tickSteps.length - 1]
    const ticks = []
    for (let date = start; date <= end; date = addDays(date, stepDays)) {
        ticks.push({ x: xOf(date), date })
    }

    return {
        positions,
        dates,
        axis: { start, end, pxPerDay, rowHeight, rowCount: rows.length, ticks, stepDays },
    }
}
