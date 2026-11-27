import { useMemo } from 'react'
import { useDataQuery } from '@dhis2/app-runtime'
import { relationshipTypesQuery } from './queries'

// All relationship types: { byId: { id: type }, names: { id: name } }
export const useRelationshipTypes = () => {
    const { data } = useDataQuery(relationshipTypesQuery)
    return useMemo(() => {
        const types = data?.rts.relationshipTypes || []
        return {
            byId: Object.fromEntries(types.map(type => [type.id, type])),
            names: Object.fromEntries(types.map(type => [type.id, type.name])),
        }
    }, [data])
}
