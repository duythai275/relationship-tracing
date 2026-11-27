import React from 'react'
import { useDataQuery } from '@dhis2/app-runtime'
import { OrganisationUnitTree, CircularLoader } from '@dhis2/ui'
import { meOrgUnitsQuery } from '../../data/queries'
import i18n from '../../locales'

// Tree roots: the user's search and capture org units, without units that
// are already below another root
const getRoots = me => {
    const units = [...(me.teiSearchOrganisationUnits || []), ...(me.organisationUnits || [])]
    const paths = Array.from(new Set(units.map(unit => unit.path)))
    return paths
        .filter(path => !paths.some(other => other !== path && path.startsWith(`${other}/`)))
        .map(path => path.split('/').pop())
}

// Paths of the ancestors of a node, so the tree opens down to it
const getAncestorPaths = path => {
    const ids = path.split('/').filter(Boolean)
    return ids.slice(0, -1).map((_, i) => `/${ids.slice(0, i + 1).join('/')}`)
}

export const OrgUnitSelect = ({ value, onChange }) => {
    const { loading, error, data } = useDataQuery(meOrgUnitsQuery)

    return (
        <div className="org-unit-select">
            <span className="org-unit-select-label">{i18n.t('Organisation unit')}</span>
            <span className="org-unit-select-selected">
                {value ? value.displayName : i18n.t('No organisation unit selected')}
            </span>
            <div className="org-unit-select-tree">
                {loading && <CircularLoader small />}
                {error && i18n.t('Could not load organisation units')}
                {data && (
                    <OrganisationUnitTree
                        roots={getRoots(data.me)}
                        singleSelection
                        selected={value ? [value.path] : []}
                        initiallyExpanded={value ? getAncestorPaths(value.path) : []}
                        onChange={({ id, path, displayName }) => onChange({ id, path, displayName })}
                    />
                )}
            </div>
        </div>
    )
}
