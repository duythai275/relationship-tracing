import React from 'react'
import { Button, IconClock16 } from '@dhis2/ui'
import i18n from '../../locales'

// Opens and closes the timeline. Disabled until the graph layout is done,
// or when the TEIs have fewer than two dates.
export const TimelineButton = ({ timeline, layoutReady }) => {
    const tooFewDates = timeline.steps.length < 2
    return (
        <Button
            small
            icon={<IconClock16 />}
            toggled={timeline.active}
            disabled={!layoutReady || tooFewDates}
            title={
                !layoutReady
                    ? i18n.t('Available when the graph is ready')
                    : tooFewDates
                        ? i18n.t('Not enough enrollment dates for a timeline')
                        : undefined
            }
            onClick={timeline.active ? timeline.close : timeline.open}
        >
            {i18n.t('Timeline')}
        </Button>
    )
}
