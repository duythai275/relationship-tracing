/* Converts visualizations saved before 1.0.0 to the main-program format.
 * Old configs have free templates plus `relationshipTemplates`
 * ({ [rtId]: { from: templateId, to: templateId } }) mapping each
 * relationship type to the templates on its two sides. */

import {
    buildTemplates,
    generateTemplate,
    getRelatedTargets,
    isProgramLinkedByRTs,
    isTeiToTeiType,
} from './relatedTemplates'

export const isLegacyVisualization = visualization =>
    !!visualization && 'relationshipTemplates' in visualization

// The main program is the old template used most often on the "from" side,
// then the first template whose program is linked by a selected type
const findMainTemplate = (templates, relationshipTemplates, linked) => {
    const fromCount = {}
    Object.values(relationshipTemplates || {}).forEach(({ from }) => {
        if (from !== undefined) {
            fromCount[String(from)] = (fromCount[String(from)] || 0) + 1
        }
    })
    const candidates = templates.filter(linked)
    return candidates.reduce(
        (best, template) =>
            (fromCount[String(template.id)] || 0) > (fromCount[String(best.id)] || 0)
                ? template
                : best,
        candidates[0]
    )
}

// The conversion depends on the metadata the current user can read. Only save
// it when nothing was missing: every selected relationship type and every
// template program is visible, and a main program was found. Otherwise a user
// with less access would overwrite the config for everyone.
export const canSaveMigration = (visualization, migrated, meta) =>
    !!migrated.teTemplates[0]?.program &&
    (visualization.selectedRTs || []).every(id => meta.relationshipTypesInv[id]) &&
    (visualization.teTemplates || []).every(
        template => !template.program || meta.programById[template.program]
    )

const withoutLegacyFields = ({ genderAttribute, genderMaleMatch, ...template }) => template

export const migrateVisualization = (visualization, meta) => {
    const { relationshipTypesInv, programById } = meta
    const { relationshipTemplates, ...rest } = visualization

    const selectedRTs = (visualization.selectedRTs || []).filter(
        id => relationshipTypesInv[id] && isTeiToTeiType(relationshipTypesInv[id])
    )
    const oldTemplates = (visualization.teTemplates || []).map(withoutLegacyFields)

    const mainTemplate = findMainTemplate(
        oldTemplates,
        relationshipTemplates,
        template =>
            !!programById[template.program] &&
            isProgramLinkedByRTs(programById[template.program], selectedRTs, relationshipTypesInv)
    )

    // No usable main program: keep the visualization, the user has to edit it
    if (!mainTemplate) {
        return { ...rest, selectedRTs, teTemplates: [generateTemplate(0)] }
    }

    const mainProgram = programById[mainTemplate.program]
    const main = { ...mainTemplate, id: 0, te: mainProgram.trackedEntityType?.id }
    const targets = getRelatedTargets(mainProgram, selectedRTs, relationshipTypesInv, programById)
    // buildTemplates reuses templates 1+ of the previous list by program,
    // so pass the other old templates to keep their names, colors and labels
    const previous = [main, ...oldTemplates.filter(template => template !== mainTemplate)]

    return {
        ...rest,
        selectedRTs,
        teTemplates: buildTemplates(main, targets, previous),
    }
}
