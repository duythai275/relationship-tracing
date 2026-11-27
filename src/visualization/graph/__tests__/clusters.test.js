import { getCluster, getClusterIndex } from '../clusters'

// Two cases sharing contact c2 form one cluster; case3 has its own contact
const edges = [
    { from: 'case1', to: 'c1' },
    { from: 'case1', to: 'c2' },
    { from: 'case2', to: 'c2' },
    { from: 'case3', to: 'c3' },
]

describe('getCluster', () => {
    it('follows edges in both directions through shared nodes', () => {
        expect([...getCluster(edges, 'c1')].sort()).toEqual(['c1', 'c2', 'case1', 'case2'])
    })

    it('does not include other clusters', () => {
        expect([...getCluster(edges, 'case3')].sort()).toEqual(['c3', 'case3'])
    })

    it('returns just the node when it has no edges', () => {
        expect([...getCluster(edges, 'alone')]).toEqual(['alone'])
    })
})

describe('getClusterIndex', () => {
    it('numbers clusters from the largest and includes single nodes', () => {
        const index = getClusterIndex(['case3', 'c3', 'case1', 'c1', 'c2', 'case2', 'alone'], edges)
        expect(index.case2).toEqual({ number: 1, size: 4 })
        expect(index.c3).toEqual({ number: 2, size: 2 })
        expect(index.alone).toEqual({ number: 3, size: 1 })
    })
})
