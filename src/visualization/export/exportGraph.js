/* Builds the CSV and PNG exports of the graph and downloads them. */

import { getClusterIndex } from '../graph/clusters'

const escapeCell = value => {
    const text = value === undefined || value === null ? '' : String(value)
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export const toCSV = rows => rows.map(row => row.map(escapeCell).join(',')).join('\r\n')

// One row per drawn TEI. describe(tei) returns { program, role } as shown in
// the card. Attribute columns are the union of all TEIs' attributes, in the
// order they are first seen.
export const buildTeiRows = ({ nodes, edges, instances, attributeNames, describe, headers }) => {
    const clusters = getClusterIndex(nodes.map(node => node.id), edges)
    const attributeIds = []
    const knownAttributes = new Set()
    nodes.forEach(node => {
        Object.keys(instances[node.id].attributes).forEach(id => {
            if (!knownAttributes.has(id)) {
                knownAttributes.add(id)
                attributeIds.push(id)
            }
        })
    })
    const header = [
        headers.tei, headers.program, headers.role, headers.relationships,
        headers.cluster, headers.clusterSize,
        ...attributeIds.map(id => attributeNames[id] || id),
    ]
    const rows = nodes.map(node => {
        const tei = instances[node.id]
        const { program, role } = describe(tei)
        return [
            node.id, program, role, node.value,
            clusters[node.id].number, clusters[node.id].size,
            ...attributeIds.map(id => tei.attributes[id]),
        ]
    })
    return [header, ...rows]
}

// One row per drawn edge
export const buildRelationshipRows = ({ nodes, edges, relationshipTypeNames, headers }) => {
    const labels = Object.fromEntries(nodes.map(node => [node.id, node.label]))
    const header = [
        headers.relationship, headers.type,
        headers.fromId, headers.fromLabel, headers.toId, headers.toLabel,
    ]
    const rows = edges.map(edge => [
        edge.id,
        relationshipTypeNames[edge.relationshipType] || edge.relationshipType,
        edge.from, labels[edge.from], edge.to, labels[edge.to],
    ])
    return [header, ...rows]
}

// "Name_2026-01-01_2026-01-31_suffix.ext", without characters that are not
// allowed in file names
export const exportFileName = (name, { startDate, endDate }, suffix, extension) =>
    `${[name, startDate, endDate, suffix].filter(Boolean).join('_')}.${extension}`
        .replace(/[\\/:*?"<>|\s]+/g, '_')

const downloadBlob = (blob, fileName) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
}

// The byte order mark makes Excel read the file as UTF-8
export const downloadCSV = (rows, fileName) =>
    downloadBlob(new Blob(['﻿', toCSV(rows)], { type: 'text/csv;charset=utf-8' }), fileName)

// Legend box in the bottom-right corner of the image. items: [{ role, symbol:
// 'circle' | 'line', color, text }], sizes in CSS pixels scaled by `ratio`.
const drawLegend = (ctx, items, width, height, ratio) => {
    const px = n => n * ratio
    const padding = px(12)
    const rowHeight = px(20)
    const roleHeight = px(16)
    const symbolSize = px(14)
    const textFont = `${px(13)}px Roboto, sans-serif`
    const roleFont = `${px(10)}px Roboto, sans-serif`

    let textWidth = 0
    let boxHeight = padding * 2
    items.forEach(item => {
        ctx.font = textFont
        textWidth = Math.max(textWidth, ctx.measureText(item.text).width)
        if (item.role) {
            ctx.font = roleFont
            textWidth = Math.max(textWidth, ctx.measureText(item.role.toUpperCase()).width - symbolSize - px(8))
            boxHeight += roleHeight
        }
        boxHeight += rowHeight
    })
    const boxWidth = padding * 2 + symbolSize + px(8) + textWidth
    const left = width - boxWidth - px(16)
    let y = height - boxHeight - px(16)

    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#e0e2e4'
    ctx.lineWidth = px(1)
    ctx.fillRect(left, y, boxWidth, boxHeight)
    ctx.strokeRect(left, y, boxWidth, boxHeight)

    y += padding
    ctx.textBaseline = 'middle'
    items.forEach(item => {
        if (item.role) {
            ctx.font = roleFont
            ctx.fillStyle = '#4a5768'
            ctx.fillText(item.role.toUpperCase(), left + padding, y + roleHeight / 2)
            y += roleHeight
        }
        const middle = y + rowHeight / 2
        const symbolLeft = left + padding
        ctx.fillStyle = item.color
        if (item.symbol === 'line') {
            ctx.fillRect(symbolLeft, middle - px(1.5), symbolSize, px(3))
        } else {
            ctx.beginPath()
            ctx.arc(symbolLeft + symbolSize / 2, middle, symbolSize / 2, 0, 2 * Math.PI)
            ctx.fill()
            ctx.strokeStyle = item.borderColor || '#4e8ecc'
            ctx.lineWidth = px(item.borderColor ? 2 : 1)
            ctx.stroke()
        }
        ctx.font = textFont
        ctx.fillStyle = '#212934'
        ctx.fillText(item.text, symbolLeft + symbolSize + px(8), middle)
        y += rowHeight
    })
}

// Saves the graph canvas as it is on screen, on a white background, with
// the legend drawn on top
export const downloadPNG = (graphCanvas, legendItems, fileName) => {
    const canvas = document.createElement('canvas')
    canvas.width = graphCanvas.width
    canvas.height = graphCanvas.height
    const ratio = graphCanvas.width / (graphCanvas.clientWidth || graphCanvas.width)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(graphCanvas, 0, 0)
    drawLegend(ctx, legendItems, canvas.width, canvas.height, ratio)
    canvas.toBlob(blob => downloadBlob(blob, fileName), 'image/png')
}
