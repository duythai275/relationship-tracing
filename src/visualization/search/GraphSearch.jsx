import React, { useMemo, useState } from 'react'
import { Input, IconSearch16 } from '@dhis2/ui'
import { searchTEIs, minQueryLength } from './searchTEIs'
import i18n from '../../locales'
import './GraphSearch.css'

const resultLimit = 20

// Search box over the graph: finds drawn TEIs by any attribute value and
// calls onSelect with the node id of the picked result
export const GraphSearch = ({ instances, nodes, attributeNames, onSelect }) => {
    const [query, setQuery] = useState('')
    const [open, setOpen] = useState(false)

    const nodeById = useMemo(
        () => Object.fromEntries(nodes.map(node => [node.id, node])),
        [nodes]
    )
    const { matches, total } = useMemo(
        () => searchTEIs(instances, Object.keys(nodeById), query, resultLimit),
        [instances, nodeById, query]
    )

    const pick = match => {
        setOpen(false)
        onSelect(match.id)
    }

    const onKeyDown = (_, event) => {
        if (event.key === 'Enter' && matches.length) {
            pick(matches[0])
        } else if (event.key === 'Escape') {
            setQuery('')
            setOpen(false)
        }
    }

    const showResults = open && query.trim().length >= minQueryLength

    return (
        <div className="graph-search visualization-overlay">
            <Input
                dense
                clearable
                prefixIcon={<IconSearch16 />}
                placeholder={i18n.t('Search by any attribute')}
                value={query}
                onChange={({ value }) => {
                    setQuery(value)
                    setOpen(true)
                }}
                onKeyDown={onKeyDown}
            />
            {showResults && (
                <ul className="graph-search-results">
                    {matches.map(match => {
                        const node = nodeById[match.id]
                        const attributeName = attributeNames[match.attribute]
                        return (
                            <li key={match.id}>
                                <button type="button" onClick={() => pick(match)}>
                                    <span
                                        className="graph-search-dot"
                                        style={{ backgroundColor: node.color.background }}
                                    />
                                    <span className="graph-search-text">
                                        <span className="graph-search-label">
                                            {node.label || match.value}
                                        </span>
                                        <span className="graph-search-match">
                                            {attributeName ? `${attributeName}: ${match.value}` : match.value}
                                        </span>
                                    </span>
                                </button>
                            </li>
                        )
                    })}
                    {total === 0 && (
                        <li className="graph-search-info">{i18n.t('No TEI found')}</li>
                    )}
                    {total > matches.length && (
                        <li className="graph-search-info">
                            {i18n.t('Showing {{shown}} of {{total}} matches, type more to narrow down', {
                                shown: matches.length,
                                total,
                            })}
                        </li>
                    )}
                </ul>
            )}
        </div>
    )
}
