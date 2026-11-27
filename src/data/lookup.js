/* Looking up TEIs by ID, shared by the period view and trace mode. IDs are
 * fetched in batches, by program first (which gives the TEI its template
 * group), then by tracked entity type for the ones still missing. */

import { teisByIdQuery, teiIdBatchSize } from './queries';
import { normalizeTEIList } from './normalizeTEI';

// Group for related TEIs that are not enrolled in any template's program
export const OTHER_GROUP = 'other'
// Stop before drawing when the graph would have more nodes than this
export const maxGraphSize = 10000
const maxConcurrentRequests = 6

const chunk = (items, size) => {
    const chunks = []
    for (let i = 0; i < items.length; i += size) {
        chunks.push(items.slice(i, i + size))
    }
    return chunks
}

// Like Promise.all(items.map(fn)), but with at most `limit` calls in flight
const mapWithConcurrency = async (items, limit, fn) => {
    const results = new Array(items.length)
    let next = 0
    const worker = async () => {
        while (next < items.length) {
            const i = next++
            results[i] = await fn(items[i])
        }
    }
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
    return results
}

// Runs every pass on `ids` at the same time (batches of teiIdBatchSize, one
// shared request limit). Returns the found TEIs of each pass, in pass order.
const fetchPasses = async (engine, ids, passes) => {
    const jobs = passes.flatMap((pass, index) =>
        chunk(ids, teiIdBatchSize).map(batch => ({ index, batch, scope: pass.scope }))
    )
    const responses = await mapWithConcurrency(jobs, maxConcurrentRequests, ({ batch, scope }) =>
        engine.query(teisByIdQuery, { variables: { ids: batch, ...scope } })
    )
    const found = passes.map(() => [])
    responses.forEach((response, i) => {
        found[jobs[i].index].push(...normalizeTEIList(response.teis).instances)
    })
    return found
}

// IDs at the other end of TEI -> TEI relationships that are not fetched yet.
// Only the selected types, or every type when selectedRTs is null.
// IDs in `skip` (already looked up without success) are left out.
export const collectMissingIds = (instances, selectedRTs, skip = new Set()) => {
    const selected = selectedRTs && new Set(selectedRTs)
    const missing = new Set()
    Object.values(instances).forEach(tei => {
        tei.relationships.forEach(rel => {
            if ((selected && !selected.has(rel.type)) || !rel.from || !rel.to) {
                return
            }
            const other = rel.from === tei.id ? rel.to : rel.from
            if (!instances[other] && !skip.has(other)) {
                missing.add(other)
            }
        })
    })
    return Array.from(missing)
}

// Order in which missing IDs are looked up: the main program, the related
// programs, then each tracked entity type. A TE type pass belongs to the
// "any program" template of that type if there is one, otherwise to OTHER_GROUP.
export const getPasses = teTemplates => {
    const passes = []
    teTemplates.forEach((template, index) => {
        if (template.program) {
            passes.push({ scope: { program: template.program }, group: index })
        }
    })
    const teTypes = new Set(teTemplates.map(template => template.te).filter(Boolean))
    teTypes.forEach(te => {
        const index = teTemplates.findIndex(template => !template.program && template.te === te)
        passes.push({
            scope: { trackedEntityType: te },
            group: index === -1 ? OTHER_GROUP : index,
        })
    })
    return passes
}

// getPasses plus tracked entity types that no template uses, as OTHER_GROUP:
// the types of the selected relationship types (period view), or every type
// (trace mode), so TEIs of those types are fetched instead of counted missing
export const getPassesWithTypes = (teTemplates, trackedEntityTypeIds) => {
    const passes = getPasses(teTemplates)
    const covered = new Set(teTemplates.map(template => template.te).filter(Boolean))
    trackedEntityTypeIds
        .filter(te => !covered.has(te))
        .forEach(te => passes.push({ scope: { trackedEntityType: te }, group: OTHER_GROUP }))
    return passes
}

// Looks up `ids` and adds the found TEIs to `instances` with their pass's
// group. All program passes run at the same time, then all tracked entity
// type passes for the IDs still missing. A TEI found by several passes gets
// the group of the first one (main program first). Returns the IDs not found.
export const lookupIds = async (engine, ids, passes, instances) => {
    let remaining = ids
    const programPasses = passes.filter(pass => pass.scope.program)
    const typePasses = passes.filter(pass => !pass.scope.program)
    for (const round of [programPasses, typePasses]) {
        if (!remaining.length || !round.length) {
            continue
        }
        const found = await fetchPasses(engine, remaining, round)
        found.forEach((teis, index) => {
            teis.forEach(tei => {
                if (!instances[tei.id]) {
                    instances[tei.id] = { ...tei, group: round[index].group }
                }
            })
        })
        remaining = remaining.filter(id => !instances[id])
    }
    return remaining
}
