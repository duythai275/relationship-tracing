import React from 'react'
import { MultiSelect, MultiSelectOption } from '@dhis2/ui';
import { isTeiToTeiType } from './relatedTemplates';

export const RelationshipTypeSelect = ({selectedRTs, selectedTEs: previousTEs = [], rts, onChange}) => {
    // Only TEI -> TEI relationship types can be drawn in the graph
    const teiRts = rts.filter(isTeiToTeiType);
    const rtToId = {};
    teiRts.forEach(rt => {
        rtToId[rt.id] = rt;
    });

    // Selected types the current user can't read are not listed, but must not
    // be removed for everyone when this user saves
    const knownIds = new Set(rts.map(rt => rt.id));
    const hiddenRTs = selectedRTs.filter(id => !knownIds.has(id));

    const onRTChange = (ref) => {
        let selectedRTs = [...ref.selected, ...hiddenRTs];
        // TE types of hidden types are unknown, so keep the previous ones too
        let selectedTEs = Object.fromEntries(
            (hiddenRTs.length ? previousTEs : []).map(id => [id, true])
        )

        ref.selected.forEach(rt => {
            selectedTEs[rtToId[rt].fromConstraint.trackedEntityType.id] = true;
            selectedTEs[rtToId[rt].toConstraint.trackedEntityType.id] = true;
        });
        onChange({
            selectedTEs: Object.keys(selectedTEs),
            selectedRTs
        });
    }

    return (
        <MultiSelect onChange={onRTChange} selected={selectedRTs.filter(id => rtToId[id])}>
            {teiRts.map(rt =>
                <MultiSelectOption label={rt.name} value={rt.id} key={rt.id}/>
            )}
        </MultiSelect>
    );
};
