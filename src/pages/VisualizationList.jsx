import React from 'react'
import { useVisualizationList } from '../data/useDataStore.js'
import {Link} from 'react-router-dom'
import { Menu, MenuItem, CircularLoader } from '@dhis2/ui'
import i18n from '../locales/index.js'

import networkIcon from './network.svg'

export const VisualizationList = () => {
    const [visualizations, , loading] = useVisualizationList()

    if (loading) {
        return <CircularLoader />
    }

    if (visualizations.length === 0) {
        return <p>
            {i18n.t('No saved visualizations found, use the button below to create one!')}
        </p>
    }

    visualizations.sort((a, b) => 
        a.name === b.name ? 0 : a.name < b.name ? -1 : 1
    )

    return (
        <Menu>
        {visualizations.map(visualization =>
            <Link component={MenuItem} icon={<img width={24} src={networkIcon} />} label={visualization.name} to={`/visualization/${visualization.id}`} key={visualization.id}>
            </Link>
        )}
        </Menu>
    )
}