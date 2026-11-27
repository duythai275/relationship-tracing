import React from 'react'
import { Topbar } from '../shared/layouts'
import { LinkButton } from '../shared/LinkButton.jsx'
import { Button } from '@dhis2/ui'
import { useLocation } from 'react-router-dom'
import i18n from '@dhis2/d2-i18n'

export const VisualizationTopbar = ({ id, name, onDelete }) => {
    // Keep the date range and org unit, so saving the edit comes back to the same graph
    const { search } = useLocation()
    return <Topbar>
        <div className="grid-row grid-row-md">
            <div className="visualization-topbar-leftpane">
                <LinkButton secondary to={`/`}>&larr; {i18n.t('All visualizations')} {/*&larr; Back*/}</LinkButton>
            </div>
            <span className="visualization-title">
                {name}
            </span>
        </div>
        <div className="grid-row grid-sm">
            <LinkButton to={`/visualization/${id}/edit${search}`}>{i18n.t("Edit")}</LinkButton>
            <Button destructive onClick={onDelete}>{i18n.t("Delete")}</Button>
        </div>
    </Topbar>
}
