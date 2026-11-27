import React from "react";
import {
  Card,
  SingleSelectField,
  SingleSelectOption,
  SwitchField,
  InputField,
  MultiSelectField,
  MultiSelectOption,
} from "@dhis2/ui";
import { SliderPicker } from "react-color";
import i18n from "../locales";

const TemplatePreview = ({ template, attributeOptions }) => {
  const label =
    template.useLabel &&
    template.labelAttributes
      .map((id) => attributeOptions.find((att) => att.id === id)?.displayName)
      .filter(Boolean)
      .join(" | ");

  return (
    <div>
      <div
        className="te-node-preview"
        style={{ backgroundColor: template.color }}
      >
      </div>
      <div className="te-node-preview-label">
        <p>{label || <span>&nbsp;</span>}</p>
      </div>
    </div>
  );
};

// Attributes available for node labels: the program's attributes, or the
// tracked entity type's attributes when the template has no program.
const getAttributeOptions = (template, programById, teTypeById) => {
  if (template.program) {
    return (programById[template.program]?.programTrackedEntityAttributes || [])
      .map((pta) => pta.trackedEntityAttribute);
  }
  return (teTypeById[template.te]?.trackedEntityTypeAttributes || [])
    .map((tea) => tea.trackedEntityAttribute);
};

export const TrackedEntityTemplateEditor = ({
  template,
  isMain,
  programOptions,
  programById,
  teTypeById,
  linkedBy,
  programError,
  onFieldChanged,
}) => {
  const attributeOptions = getAttributeOptions(template, programById, teTypeById);

  const onColorChanged = (color) => {
    onFieldChanged(template.id, "color", color.hex);
  };

  const onNameChanged = (name) => {
    onFieldChanged(template.id, "name", name);
  };

  const onProgramChanged = (selection) => {
    onFieldChanged(template.id, "program", selection.selected);
    onFieldChanged(template.id, "labelAttributes", []);
  };

  const onLabelToggle = (value) => {
    onFieldChanged(template.id, "useLabel", value.checked);
  };

  const onLabelAttributesChanged = (value) => {
    onFieldChanged(template.id, "labelAttributes", value.selected);
  };

  const relatedProgramName = template.program
    ? programById[template.program]?.displayName
    : i18n.t("{{name}} (any program)", { name: teTypeById[template.te]?.displayName });

  return (
    <Card>
      <div className="te-card">
        <div className="te-card-header">
          <h4 className="te-card-title">
            {isMain ? i18n.t("Main program") : i18n.t("Related program")}
          </h4>
          <TemplatePreview template={template} attributeOptions={attributeOptions} />
        </div>
        <div className="te-configs">
          <InputField
            label={i18n.t("Template name")}
            error={!template.name.length}
            onChange={({ value }) => onNameChanged(value)}
            value={template.name}
          />
          <SliderPicker color={template.color} onChange={onColorChanged} />
          {isMain ? (
            <SingleSelectField
              label={i18n.t("Program")}
              selected={template.program}
              error={!!programError}
              validationText={programError}
              onChange={onProgramChanged}
            >
              {programOptions.map((pg) => (
                <SingleSelectOption
                  label={pg.displayName}
                  value={pg.id}
                  key={pg.id}
                />
              ))}
            </SingleSelectField>
          ) : (
            <>
              <InputField
                label={i18n.t("Program")}
                value={relatedProgramName}
                disabled
              />
              <p className="te-linked-by">
                {i18n.t("Linked by")}: {linkedBy.join(", ")}
              </p>
            </>
          )}
          {(template.program || template.te) && (
            <>
              <SwitchField
                label={i18n.t("Show Node Label")}
                checked={template.useLabel}
                onChange={onLabelToggle}
              />
              {template.useLabel ? (
                <div>
                  <MultiSelectField
                    label={i18n.t("Node Label Attributes")}
                    selected={template.labelAttributes}
                    onChange={onLabelAttributesChanged}
                  >
                    {attributeOptions.map((att) => (
                      <MultiSelectOption
                        label={att.displayName}
                        value={att.id}
                        key={att.id}
                      />
                    ))}
                  </MultiSelectField>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </Card>
  );
};
