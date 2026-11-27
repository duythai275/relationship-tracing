import React, { useState } from 'react'
import { DropdownButton, FlyoutMenu, MenuItem, MenuDivider, MenuSectionHeader } from '@dhis2/ui'
import i18n from '../../locales'

// Export button, in the tools over the graph (top-right)
export const ExportMenu = ({ onExportPNG, onExportTeis, onExportRelationships }) => {
    const [open, setOpen] = useState(false)
    const run = action => () => {
        setOpen(false)
        action()
    }

    return (
        <div>
            <DropdownButton
                small
                open={open}
                onClick={({ open }) => setOpen(open)}
                component={
                    <FlyoutMenu dense>
                        <MenuItem label={i18n.t('Image (PNG)')} onClick={run(onExportPNG)} />
                        <MenuDivider dense />
                        <MenuSectionHeader dense label={i18n.t('Data files contain personal data')} />
                        <MenuItem label={i18n.t('TEIs (CSV)')} onClick={run(onExportTeis)} />
                        <MenuItem label={i18n.t('Relationships (CSV)')} onClick={run(onExportRelationships)} />
                    </FlyoutMenu>
                }
            >
                {i18n.t('Export')}
            </DropdownButton>
        </div>
    )
}
