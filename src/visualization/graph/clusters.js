const getNeighbours = edges => {
    const neighbours = {}
    edges.forEach(({ from, to }) => {
        ;(neighbours[from] = neighbours[from] || []).push(to)
        ;(neighbours[to] = neighbours[to] || []).push(from)
    })
    return neighbours
}

const collectCluster = (neighbours, nodeId) => {
    const cluster = new Set([nodeId])
    const queue = [nodeId]
    while (queue.length) {
        const id = queue.shift()
        ;(neighbours[id] || []).forEach(other => {
            if (!cluster.has(other)) {
                cluster.add(other)
                queue.push(other)
            }
        })
    }
    return cluster
}

// Ids of all nodes connected to `nodeId`, directly or through other nodes
// (its connected component), following edges in both directions
export const getCluster = (edges, nodeId) => collectCluster(getNeighbours(edges), nodeId)

// All clusters (Sets of node ids), largest first; nodes without edges are
// clusters of their own. The sort is stable, so equal sizes keep node order.
export const getClusters = (nodeIds, edges) => {
    const neighbours = getNeighbours(edges)
    const clusters = []
    const seen = new Set()
    nodeIds.forEach(id => {
        if (!seen.has(id)) {
            const cluster = collectCluster(neighbours, id)
            cluster.forEach(member => seen.add(member))
            clusters.push(cluster)
        }
    })
    return clusters.sort((a, b) => b.size - a.size)
}

// Cluster number and size for every node. Clusters are numbered from 1,
// largest first.
export const getClusterIndex = (nodeIds, edges) => {
    const clusters = getClusters(nodeIds, edges)
    const index = {}
    clusters.forEach((cluster, i) => {
        cluster.forEach(id => {
            index[id] = { number: i + 1, size: cluster.size }
        })
    })
    return index
}
