import React, { useEffect, useState } from 'react'
import { Button, IconChevronLeft16, IconChevronRight16, IconCross16 } from '@dhis2/ui'
import i18n from '../../locales'
import './TimelineBar.css'

const speeds = [1, 2, 4]
// Time per step at 1x
const stepMs = 500

const formatDate = date =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
    })

// Slider over the timeline steps (dates), with play / pause and speed.
// index: current step; TEIs dated after steps[index] are hidden by the parent.
export const TimelineBar = ({ steps, index, onIndexChange, shownCount, totalCount, onClose }) => {
    const [playing, setPlaying] = useState(false)
    const [speed, setSpeed] = useState(1)
    const last = steps.length - 1

    useEffect(() => {
        if (!playing) {
            return
        }
        if (index >= last) {
            setPlaying(false)
            return
        }
        const timer = setTimeout(() => onIndexChange(index + 1), stepMs / speed)
        return () => clearTimeout(timer)
    }, [playing, index, last, speed, onIndexChange])

    const togglePlay = () => {
        if (!playing && index >= last) {
            // Play again from the start
            onIndexChange(0)
        }
        setPlaying(!playing)
    }

    const goTo = next => {
        setPlaying(false)
        onIndexChange(Math.max(0, Math.min(last, next)))
    }

    const nextSpeed = speeds[(speeds.indexOf(speed) + 1) % speeds.length]

    return (
        <div className="timeline-bar visualization-overlay">
            <Button small primary onClick={togglePlay} title={playing ? i18n.t('Pause') : i18n.t('Play')}>
                <span className="timeline-play">{playing ? '❚❚' : '▶'}</span>
            </Button>
            <Button small icon={<IconChevronLeft16 />} disabled={index === 0} onClick={() => goTo(index - 1)} title={i18n.t('Previous step')} />
            <input
                className="timeline-slider"
                type="range"
                min={0}
                max={last}
                value={index}
                onChange={event => goTo(Number(event.target.value))}
                aria-label={i18n.t('Timeline')}
            />
            <Button small icon={<IconChevronRight16 />} disabled={index === last} onClick={() => goTo(index + 1)} title={i18n.t('Next step')} />
            <div className="timeline-label">
                <span className="timeline-date">
                    {i18n.t('Enrolled by {{date}}', { date: formatDate(steps[index]), interpolation: { escapeValue: false } })}
                </span>
                <span>{i18n.t('{{shown}} of {{total}} TEIs', { shown: shownCount, total: totalCount })}</span>
            </div>
            <Button small onClick={() => setSpeed(nextSpeed)} title={i18n.t('Playback speed')}>
                {`${speed}×`}
            </Button>
            <Button small icon={<IconCross16 />} onClick={onClose} title={i18n.t('Close timeline')} />
        </div>
    )
}
