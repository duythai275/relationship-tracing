export const teiQueryMaxSize = 3000

// One TEI with its attributes in a program, for the details popup
export const teiDetailsQuery = {
    tei: {
        resource: 'tracker/trackedEntities',
        id: ({id}) => id,
        params: ({ program }) => ({
            program,
            fields: [
                'attributes[attribute,displayName,value]',
                'enrollments[program]',
                'orgUnit'
            ]
        })
    }
};


export const relationshipTypesQuery = {
    rts: {
        resource: "relationshipTypes",
        params: () => ({
            paging: 'false',
            fields: [
                "id", "name", "fromToName", "toFromName", "bidirectional", "description",
                "fromConstraint[relationshipEntity,trackedEntityType[id,displayName],program[id,displayName]]",
                "toConstraint[relationshipEntity,trackedEntityType[id,displayName],program[id,displayName]]",
            ],

        })
    }
};

export const trackedEntityTypes = {
    tes: {
        resource: `trackedEntityTypes`,
        params: () => ({
            paging: "false",
            fields: ["id", "displayName", "trackedEntityTypeAttributes[trackedEntityAttribute[id,displayName]]"]
        })
    }
};

export const programsQuery = {
    ps: {
        resource: `programs`,
        params: () => ({
            paging: "false",
            filter: 'programType:eq:WITH_REGISTRATION',
            fields: ["id", "displayName", "trackedEntityType[id,displayName]", "relatedProgram[id,displayName]", "programTrackedEntityAttributes[id,displayName,trackedEntityAttribute[id,displayName]]"]
        })
    }
};

// Program settings for the TEI card: "Display in list" attributes and the
// stages' "Display in reports" data elements, with option names
const cardFieldMeta = 'id,displayName,valueType,optionSet[options[code,displayName]]'
export const programCardMetaQuery = {
    program: {
        resource: 'programs',
        id: ({ id }) => id,
        params: {
            fields: [
                'id',
                `programTrackedEntityAttributes[displayInList,trackedEntityAttribute[${cardFieldMeta}]]`,
                `programStages[id,displayName,repeatable,programStageDataElements[displayInReports,dataElement[${cardFieldMeta}]]]`,
            ].join(','),
        },
    },
};

// Events of one TEI in one program, oldest first, for the TEI card
export const teiEventsQuery = {
    events: {
        resource: 'tracker/events',
        params: ({ tei, program }) => ({
            trackedEntity: tei,
            program,
            order: 'occurredAt:asc',
            pageSize: 50,
            fields: 'event,enrollment,programStage,occurredAt,status,dataValues[dataElement,value]',
        }),
    },
};

// IDs of all tracked entity types, for looking up TEIs of any type when tracing
export const trackedEntityTypeIdsQuery = {
    tes: {
        resource: 'trackedEntityTypes',
        params: { paging: 'false', fields: 'id' },
    },
};

// Number of tracked entity IDs per request when fetching related TEIs by ID
export const teiIdBatchSize = 50

const teiFields = [
    'trackedEntity',
    'attributes[attribute,value]',
    'enrollments[program,enrolledAt]',
    'relationships[relationship,relationshipType,from[trackedEntity[trackedEntity]],to[trackedEntity[trackedEntity]]]',
]

// Main program TEIs: enrolled in the date range, in the org unit or below it,
// any enrollment status. totalPages gives the real total for the cap warning.
// Without an org unit, falls back to everything the user can access.
export const mainProgramTEIQuery = {
    teis: {
        resource: 'tracker/trackedEntities',
        params: ({ program, orgUnit, startDate, endDate }) => ({
            program,
            ...(orgUnit
                ? { orgUnits: orgUnit, orgUnitMode: 'DESCENDANTS' }
                : { orgUnitMode: 'ACCESSIBLE' }),
            enrollmentEnrolledAfter: startDate,
            enrollmentEnrolledBefore: endDate,
            pageSize: teiQueryMaxSize,
            totalPages: true,
            fields: teiFields,
        })
    }
};

// Related TEIs by ID (one batch), scoped by program or tracked entity type.
// No date, org unit or status filter.
export const teisByIdQuery = {
    teis: {
        resource: 'tracker/trackedEntities',
        params: ({ ids, program, trackedEntityType }) => ({
            trackedEntities: ids.join(','),
            ...(program ? { program } : { trackedEntityType }),
            orgUnitMode: 'ACCESSIBLE',
            pageSize: ids.length,
            fields: teiFields,
        })
    }
};

// Org units the user can query tracked entities in: search scope and capture scope
export const meOrgUnitsQuery = {
    me: {
        resource: 'me',
        params: {
            fields: 'organisationUnits[id,path],teiSearchOrganisationUnits[id,path]',
        },
    },
};

export const orgUnitQuery = {
    ou: {
        resource: 'organisationUnits',
        id: ({ id }) => id,
        params: {
            fields: 'id,displayName,path',
        },
    },
};
