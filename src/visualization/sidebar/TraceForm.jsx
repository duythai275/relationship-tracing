import React, { useState } from 'react'
import { Button, InputField, SingleSelectField, SingleSelectOption } from '@dhis2/ui'
import { defaultTraceHops, isUid, traceHopOptions } from '../url'
import i18n from '../../locales'

// Sidebar form to trace the TEIs connected to one TEI, by its UID, up to a
// number of relationship levels. trace: { tei, hops } when trace mode is on.
export const TraceForm = ({ trace, onTrace }) => {
    const [tei, setTei] = useState(trace?.tei || '')
    const [hops, setHops] = useState(trace?.hops || defaultTraceHops)
    const value = tei.trim()
    const invalid = value !== '' && !isUid(value)
    const unchanged = value === trace?.tei && hops === trace?.hops

    const onSubmit = e => {
        e.preventDefault()
        onTrace(value, hops)
    }

    return (
        <form onSubmit={onSubmit}>
            <div className="grid-col grid-col-sm">
                <InputField
                    label={i18n.t('Trace a person')}
                    placeholder={i18n.t('TEI UID')}
                    helpText={i18n.t('Shows everyone connected to this TEI, through any relationship type, ignoring the date range and organisation unit.')}
                    value={tei}
                    error={invalid}
                    validationText={invalid ? i18n.t('A UID has 11 letters and digits and starts with a letter') : undefined}
                    onChange={({ value }) => setTei(value)}
                />
                <SingleSelectField
                    label={i18n.t('Relationship levels (hops)')}
                    selected={hops}
                    onChange={({ selected }) => setHops(selected)}
                >
                    {traceHopOptions.map(option => (
                        <SingleSelectOption
                            key={option}
                            value={option}
                            label={option === 'all' ? i18n.t('All levels') : option}
                        />
                    ))}
                </SingleSelectField>
                <Button type="submit" primary disabled={!value || invalid || unchanged}>
                    {i18n.t('Trace')}
                </Button>
            </div>
        </form>
    )
}
