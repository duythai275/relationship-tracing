/* The visualization page's URL is the single source of truth for what is
 * shown: the period filters and trace mode live in its query string. */

const datePattern = /^\d{4}-\d{2}-\d{2}$/

// DHIS2 UID: 11 letters or digits, starting with a letter
export const isUid = value => /^[A-Za-z][A-Za-z0-9]{10}$/.test(value)

// Period view: `startDate`, `endDate` (main program enrollment date) and `ou`.
// All three are required; anything else (e.g. old per-program links) is ignored.
export const parseQuery = queryString => {
    const searchParams = new URLSearchParams(queryString)
    const startDate = searchParams.get('startDate') || ''
    const endDate = searchParams.get('endDate') || ''
    const orgUnit = searchParams.get('ou') || ''
    if (!datePattern.test(startDate) || !datePattern.test(endDate) || !isUid(orgUnit)) {
        return undefined
    }
    return { startDate, endDate, orgUnit }
}

// Trace mode: `tei`, the TEIs connected to it up to `hops` levels (1-5 or
// 'all', default 2). Independent of the period params, which are kept so the
// user can go back to the period view.
export const traceHopOptions = ['1', '2', '3', '4', '5', 'all']
export const defaultTraceHops = '2'

export const parseTrace = queryString => {
    const searchParams = new URLSearchParams(queryString)
    const tei = searchParams.get('tei') || ''
    const hops = searchParams.get('hops')
    return isUid(tei)
        ? { tei, hops: traceHopOptions.includes(hops) ? hops : defaultTraceHops }
        : undefined
}

// Level limit for fetchTraceData
export const maxTraceLevels = hops => (hops === 'all' ? Infinity : Number(hops))

export const stringifyQuery = (parameters, trace) => {
    const searchParams = new URLSearchParams()
    if (parameters) {
        searchParams.set('startDate', parameters.startDate)
        searchParams.set('endDate', parameters.endDate)
        searchParams.set('ou', parameters.orgUnit)
    }
    if (trace) {
        searchParams.set('tei', trace.tei)
        searchParams.set('hops', trace.hops || defaultTraceHops)
    }
    return '?' + searchParams
}
