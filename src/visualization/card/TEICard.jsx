import React, { useEffect, useRef, useState } from 'react'
import { Button, CircularLoader } from '@dhis2/ui'
import i18n from '../../locales'
import './TEICard.css'

const connectionLimit = 5

const Rows = ({ rows }) => (
    <dl className="tei-card-rows">
        {rows.map(({ id, name, value }) => (
            <React.Fragment key={id}>
                <dt>{name}</dt>
                <dd>{value}</dd>
            </React.Fragment>
        ))}
    </dl>
)

// Summary of the focused TEI, shown in the sidebar.
// enrollments: [{ program, date }]; attributes: [{ id, name, value }];
// report: { stageName, date, values } | null; connections: [{ id, edgeId, color, text, label }]
export const TEICard = ({
    id, label, color, program, role, enrollments, clusterSize,
    detailsLoading, detailsError, attributes, report, connections,
    onShowDetails, onZoom, onTrace, onSelectConnection,
}) => {
    const [copied, setCopied] = useState(false)
    const [showAllConnections, setShowAllConnections] = useState(false)
    const cardRef = useRef(null)

    // New TEI: reset, and scroll the sidebar so the card is visible
    useEffect(() => {
        setShowAllConnections(false)
        setCopied(false)
        cardRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }, [id])

    const copyUid = () => {
        navigator.clipboard?.writeText(id).then(() => {
            setCopied(true)
            setTimeout(() => setCopied(false), 1500)
        })
    }

    const shownConnections = showAllConnections ? connections : connections.slice(0, connectionLimit)

    return (
        <div className="tei-card" ref={cardRef}>
            <div className="tei-card-title">
                <span className="tei-card-dot" style={{ backgroundColor: color }} />
                <span className="tei-card-label">{label}</span>
            </div>
            <div className="tei-card-uid">
                <code>{id}</code>
                <button type="button" className="tei-card-link" onClick={copyUid}>
                    {copied ? i18n.t('Copied') : i18n.t('Copy')}
                </button>
            </div>
            <div className="tei-card-program">
                {program ? `${program} · ${role}` : role}
            </div>
            {enrollments.map(({ program, date }) => (
                <div className="tei-card-program" key={program || 'enrollment'}>
                    {program
                        ? i18n.t('Enrolled in {{program}} on {{date}}', { program, date, interpolation: { escapeValue: false } })
                        : i18n.t('Enrolled on {{date}}', { date })}
                </div>
            ))}

            {detailsLoading && <CircularLoader extrasmall />}
            {detailsError && (
                <div className="tei-card-error">{i18n.t('Could not load the TEI details')}</div>
            )}
            {attributes.length > 0 && <Rows rows={attributes} />}
            {report && report.values.length > 0 && (
                <div className="tei-card-section">
                    <div className="tei-card-heading">{`${report.stageName} · ${report.date}`}</div>
                    <Rows rows={report.values} />
                </div>
            )}

            {connections.length > 0 && (
                <div className="tei-card-section">
                    <div className="tei-card-heading">
                        {i18n.t('Connections ({{number}})', { number: connections.length })}
                    </div>
                    <ul className="tei-card-connections">
                        {shownConnections.map(connection => (
                            <li key={connection.edgeId}>
                                <span className="tei-card-connection-line" style={{ backgroundColor: connection.color }} />
                                <span className="tei-card-connection-type">{connection.text}</span>
                                <button
                                    type="button"
                                    className="tei-card-link tei-card-connection-name"
                                    onClick={() => onSelectConnection(connection.id)}
                                >
                                    {connection.label}
                                </button>
                            </li>
                        ))}
                    </ul>
                    {connections.length > connectionLimit && (
                        <button type="button" className="tei-card-link" onClick={() => setShowAllConnections(!showAllConnections)}>
                            {showAllConnections
                                ? i18n.t('Show less')
                                : i18n.t('+{{number}} more', { number: connections.length - connectionLimit })}
                        </button>
                    )}
                </div>
            )}

            <div className="tei-card-stats">
                <span>
                    {clusterSize === 1
                        ? i18n.t('Not connected to other TEIs')
                        : i18n.t('Cluster of {{number}} TEIs', { number: clusterSize })}
                </span>
            </div>
            <div className="tei-card-actions">
                <Button small primary onClick={onShowDetails}>{i18n.t('Show details')}</Button>
                <Button small onClick={onZoom}>{i18n.t('Zoom to cluster')}</Button>
                {onTrace && (
                    <Button small onClick={onTrace}>{i18n.t('Trace all connections')}</Button>
                )}
            </div>
        </div>
    )
}
