import i18n from '../locales'
import { OTHER_GROUP } from '../data/lookup'
import { getGroupTemplate } from './graph/createVisJsConfig'

// Program and role of a TEI, as shown in the card and the CSV export
export const describeTei = (tei, visualization, programs) => {
    const template = getGroupTemplate(visualization, tei.group)
    const role = tei.group === 0
        ? tei.inFilter === false
            ? i18n.t('Main program, related, outside the filter')
            : i18n.t('Main program')
        : tei.group === OTHER_GROUP
            ? i18n.t('Enrolled in other program')
            : i18n.t('Related program')
    const program = template
        ? template.name
        : tei.enrollments
            .map(id => programs.find(program => program.id === id)?.displayName)
            .filter(Boolean)
            .join(', ')
    return { program, role }
}

// Program whose details are shown for a TEI: its template's program, else
// its first enrollment
export const getTeiProgram = (tei, visualization) =>
    getGroupTemplate(visualization, tei.group)?.program || tei.enrollments[0]
