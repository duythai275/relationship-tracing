/* Checks of the configuration editor. The editor has one stage per check:
 * a stage is shown once the stages before it are valid. */

import { isProgramLinkedByRTs } from "./relatedTemplates";

// Main program must be set and linked by at least one selected relationship type
export const isMainProgramValid = (config, meta) => {
  const mainProgram = meta.programById?.[config.teTemplates[0]?.program];
  return (
    !!mainProgram &&
    isProgramLinkedByRTs(mainProgram, config.selectedRTs, meta.relationshipTypesInv)
  );
};

const stageValidators = [
  (config) => config.name !== "",
  (config) => config.selectedRTs.length > 0,
  (config, meta) =>
    isMainProgramValid(config, meta) &&
    config.teTemplates.every((template) => !!template.name.length),
];
export const stageCount = stageValidators.length;
export const validateStage = (config, meta, stage) =>
  stage < stageCount && stageValidators[stage](config, meta);
export const isValidConfiguration = (config, meta) =>
  stageValidators.every((validate) => validate(config, meta));
