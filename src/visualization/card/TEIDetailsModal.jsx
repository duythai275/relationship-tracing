import React, { useState } from "react";
import {useDataQuery, useConfig} from '@dhis2/app-runtime';
import "./TEIDetailsModal.css";
import { teiDetailsQuery } from "../../data/queries";
import i18n from "@dhis2/d2-i18n";
import { Modal, Chip, ModalContent, ModalActions, Button, Table, TableRow, TableBody, TableCell, TableHead, TableRowHead, TableCellHead } from "@dhis2/ui";
import { Loader } from "../../shared/Loader.jsx";

export const TEIDetailsModal = ({te, programs, onClose}) => {
    const {baseUrl} = useConfig();
    const {loading, error, data, refetch} = useDataQuery(teiDetailsQuery, {
        variables: {
            id: te.id,
            program: te.program
        }
    });

    const [activeProgram, setActiveProgram] = useState(te.program)

    const onChangeProgram = (program) => {
        if (program === activeProgram) return;
        setActiveProgram(program)
        refetch({ program })
    }

    // Capture's enrollment page; it picks the enrollment from TEI + program
    const openInTracker = (programId) => {
        const params = new URLSearchParams({ teiId: te.id })
        if (programId) params.set('programId', programId)
        if (data?.tei.orgUnit) params.set('orgUnitId', data.tei.orgUnit)
        const url = `${baseUrl}/dhis-web-capture/index.html#/enrollment?${params}`;
        window.open(url, "_blank");
    };

    return (
        <Modal onClose={onClose}>
            <ModalContent>
                {loading && <Loader fullscreen />}
                {error && i18n.t('An unknown error occurred!')}
                {data && (
                    <Table>
                        <TableHead>
                            <TableRowHead>
                                <TableCellHead>{i18n.t('Enrolled programs')}</TableCellHead>
                                <TableCellHead>{data.tei.enrollments.map(enrollment => {
                                    const programName = programs.find(program => program.id === enrollment.program)?.displayName
                                    return programName ? 
                                        <Chip 
                                            key={enrollment.program}
                                            selected={enrollment.program === activeProgram}
                                            onClick={() => onChangeProgram(enrollment.program)}
                                        >
                                            {programName}
                                        </Chip> 
                                        : null
                                })}</TableCellHead>
                            </TableRowHead>
                        </TableHead>
                        <TableBody>
                            {data.tei.attributes.map(att => 
                                <TableRow key={att.attribute}>
                                    <TableCell className="info-title">{att.displayName}</TableCell>
                                    <TableCell className="info-value">{att.value}</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                )}
            </ModalContent>
            <ModalActions>
                <Button
                    className="tei-modal-tracker-button"
                    onClick={() => openInTracker(activeProgram)}
                >
                    {i18n.t('Open in Capture')}
                </Button>
                <Button onClick={onClose}>{i18n.t('Hide')}</Button>
            </ModalActions>
        </Modal>
    );
};