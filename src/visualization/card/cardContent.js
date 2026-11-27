/* Content of the TEI card: key attributes, report data elements of the first
 * event, and the TEIs directly linked to the focused TEI. */

// Value as shown to users: option name, Yes/No, date without time.
// labels: { yes, no } (translated by the caller)
export const formatValue = (value, meta = {}, labels = { yes: 'Yes', no: 'No' }) => {
    if (value === undefined || value === null || value === '') {
        return ''
    }
    const option = meta.optionSet?.options?.find(o => o.code === value)
    if (option) {
        return option.displayName
    }
    switch (meta.valueType) {
        case 'BOOLEAN':
        case 'TRUE_ONLY':
            return value === 'true' ? labels.yes : labels.no
        case 'DATE':
        case 'AGE':
            return String(value).slice(0, 10)
        case 'DATETIME':
            return String(value).slice(0, 16).replace('T', ' ')
        default:
            return String(value)
    }
}

// Attributes marked "Display in list" in the program that have a value
export const getListAttributes = (programMeta, attributes, labels) =>
    (programMeta?.programTrackedEntityAttributes || [])
        .filter(({ displayInList, trackedEntityAttribute }) => displayInList && trackedEntityAttribute)
        .map(({ trackedEntityAttribute: attribute }) => ({
            id: attribute.id,
            name: attribute.displayName,
            value: formatValue(attributes[attribute.id], attribute, labels),
        }))
        .filter(({ value }) => value !== '')

// The first event of the enrollment: the earliest event that took place
// (scheduled or skipped events have no occurredAt)
export const findFirstEvent = events =>
    events
        .filter(event => event.occurredAt && event.status !== 'SCHEDULE' && event.status !== 'SKIPPED')
        .sort((a, b) => (a.occurredAt < b.occurredAt ? -1 : a.occurredAt > b.occurredAt ? 1 : 0))[0]

// Data elements marked "Display in reports" of the first event's stage,
// or null when there is no event or the stage is repeatable
export const getReportValues = (programMeta, events, labels) => {
    const event = findFirstEvent(events)
    const stage = event && (programMeta?.programStages || []).find(s => s.id === event.programStage)
    if (!stage || stage.repeatable) {
        return null
    }
    const values = Object.fromEntries((event.dataValues || []).map(dv => [dv.dataElement, dv.value]))
    return {
        stageName: stage.displayName,
        date: event.occurredAt.slice(0, 10),
        values: (stage.programStageDataElements || [])
            .filter(({ displayInReports, dataElement }) => displayInReports && dataElement)
            .map(({ dataElement }) => ({
                id: dataElement.id,
                name: dataElement.displayName,
                value: formatValue(values[dataElement.id], dataElement, labels),
            }))
            .filter(({ value }) => value !== ''),
    }
}

// TEIs linked to `id` by a drawn edge: [{ id, edgeId, color, text }], where
// text is the relationship seen from `id` ("Contact of", "Has contact"),
// falling back to the type name. `visibleIds` (timeline) leaves out hidden TEIs.
export const getConnections = (edges, id, relationshipTypes, visibleIds) =>
    edges
        .filter(edge => edge.from === id || edge.to === id)
        .map(edge => {
            const other = edge.from === id ? edge.to : edge.from
            const type = relationshipTypes[edge.relationshipType] || {}
            const text = edge.from === id ? type.fromToName : type.toFromName
            return {
                id: other,
                edgeId: edge.id,
                color: edge.color,
                text: text || type.name || edge.relationshipType,
            }
        })
        .filter(connection => connection.id !== id && (!visibleIds || visibleIds.has(connection.id)))
