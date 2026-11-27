import React, { useState } from 'react'
import { useDataQuery } from '@dhis2/app-runtime'
import { Button, InputField, CircularLoader } from '@dhis2/ui'
import { defaultDateRange } from './dateRangeDefaults'
import { OrgUnitSelect } from './OrgUnitSelect.jsx'
import { orgUnitQuery } from '../../data/queries'
import i18n from '../../locales'
import './Sidebar.css'

// Date range and org unit for the main program. `parameters` holds the values
// currently in the URL ({ startDate, endDate, orgUnit }) or is undefined.
export const VisualizationFilters = ({ parameters, onSubmit }) => {
    const initialDates = parameters || defaultDateRange()
    const [startDate, setStartDate] = useState(initialDates.startDate)
    const [endDate, setEndDate] = useState(initialDates.endDate)
    // { id, path, displayName }; the URL only has the id, so look up the rest
    const [orgUnit, setOrgUnit] = useState(undefined)
    const initialOrgUnit = useDataQuery(orgUnitQuery, {
        lazy: !parameters?.orgUnit,
        variables: { id: parameters?.orgUnit },
        onComplete: data => setOrgUnit(data.ou),
    })

    // The tree only expands to the selection on its first render, so wait
    // for the org unit from the URL before showing it
    const waitingForOrgUnit = !!parameters?.orgUnit && !orgUnit && !initialOrgUnit.error

    const datesInvalid = !startDate || !endDate || startDate > endDate
    const dirty =
        startDate !== parameters?.startDate ||
        endDate !== parameters?.endDate ||
        orgUnit?.id !== parameters?.orgUnit

    const onFormSubmit = e => {
        e.preventDefault()
        onSubmit({ startDate, endDate, orgUnit: orgUnit.id })
    }

    return (
        <form onSubmit={onFormSubmit}>
            <div className="grid-col grid-col-sm">
                <InputField
                    label={i18n.t("Enrollment start date")}
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.value)}
                />
                <InputField
                    label={i18n.t("Enrollment end date")}
                    type="date"
                    value={endDate}
                    error={!!startDate && !!endDate && startDate > endDate}
                    validationText={
                        startDate && endDate && startDate > endDate
                            ? i18n.t("End date must be after the start date")
                            : undefined
                    }
                    onChange={e => setEndDate(e.value)}
                />
                {waitingForOrgUnit
                    ? <CircularLoader small />
                    : <OrgUnitSelect value={orgUnit} onChange={setOrgUnit} />}
                <Button type="submit" primary disabled={datesInvalid || !orgUnit || !dirty}>
                    {i18n.t("Update")}
                </Button>
            </div>
        </form>
    )
}
