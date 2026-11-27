/* Helpers for deriving the related-program templates from the main program
 * and the selected relationship types. Template 0 is always the main program;
 * templates 1+ are generated from the relationship type constraints. */

export const TEI_ENTITY = 'TRACKED_ENTITY_INSTANCE'

const colorSequence = ['red', 'blue', 'green', 'yellow', 'purple', 'black']

export const isTeiToTeiType = rt =>
    rt.fromConstraint?.relationshipEntity === TEI_ENTITY &&
    rt.toConstraint?.relationshipEntity === TEI_ENTITY

// A constraint matches a program if it names that program, or names no program
// but has the same tracked entity type.
const constraintMatchesProgram = (constraint, program) =>
    constraint.program
        ? constraint.program.id === program.id
        : !!constraint.trackedEntityType &&
          constraint.trackedEntityType.id === program.trackedEntityType?.id

export const isProgramLinkedByRTs = (program, selectedRTs, rtById) =>
    selectedRTs.some(id => {
        const rt = rtById[id]
        return (
            rt &&
            isTeiToTeiType(rt) &&
            (constraintMatchesProgram(rt.fromConstraint, program) ||
                constraintMatchesProgram(rt.toConstraint, program))
        )
    })

export const getMainProgramOptions = (selectedRTs, rtById, programs) =>
    programs.filter(program => isProgramLinkedByRTs(program, selectedRTs, rtById))

export const templateKey = template =>
    template.program ? template.program : `te:${template.te}`

// When a constraint names only a tracked entity type, fall back to the main
// program's relatedProgram if it has that tracked entity type.
const targetFromConstraint = (constraint, mainProgram, programById) => {
    const related = programById[mainProgram.relatedProgram?.id]
    if (
        !constraint.program &&
        related &&
        related.trackedEntityType?.id === constraint.trackedEntityType?.id
    ) {
        return {
            key: related.id,
            program: related.id,
            te: related.trackedEntityType.id,
            displayName: related.displayName,
        }
    }
    return constraintTarget(constraint)
}

const constraintTarget = constraint =>
    constraint.program
        ? {
              key: constraint.program.id,
              program: constraint.program.id,
              te: constraint.trackedEntityType?.id,
              displayName: constraint.program.displayName,
          }
        : {
              key: `te:${constraint.trackedEntityType.id}`,
              program: null,
              te: constraint.trackedEntityType.id,
              displayName: constraint.trackedEntityType.displayName,
          }

// Returns the programs (or TE types, when a constraint has no program) found on
// the other side of every selected relationship type that touches the main program.
export const getRelatedTargets = (mainProgram, selectedRTs, rtById, programById = {}) => {
    const targets = new Map()
    selectedRTs.forEach(id => {
        const rt = rtById[id]
        if (!rt || !isTeiToTeiType(rt)) {
            return
        }
        const sides = [
            [rt.fromConstraint, rt.toConstraint],
            [rt.toConstraint, rt.fromConstraint],
        ]
        sides.forEach(([side, other]) => {
            if (!constraintMatchesProgram(side, mainProgram)) {
                return
            }
            const target = targetFromConstraint(other, mainProgram, programById)
            if (target.program === mainProgram.id) {
                return // main program on both sides, no extra template
            }
            const existing = targets.get(target.key) || { ...target, rtIds: [] }
            if (!existing.rtIds.includes(id)) {
                existing.rtIds.push(id)
            }
            targets.set(target.key, existing)
        })
    })
    return Array.from(targets.values())
}

export const generateTemplate = (id, { name = '', program, te } = {}) => ({
    id,
    name,
    color: colorSequence[id % colorSequence.length],
    program,
    te,
    useIcon: false,
    useLabel: false,
    labelAttributes: [],
})

// Rebuilds templates 1+ from targets, keeping name/color/labels of templates
// whose target is still present.
export const buildTemplates = (mainTemplate, targets, previousTemplates = []) => {
    const previousRelated = previousTemplates.slice(1)
    const related = targets.map((target, i) => {
        const id = i + 1
        const previous = previousRelated.find(t => templateKey(t) === target.key)
        return previous
            ? { ...previous, id }
            : generateTemplate(id, {
                  name: target.displayName,
                  program: target.program,
                  te: target.te,
              })
    })
    return [{ ...mainTemplate, id: 0 }, ...related]
}
