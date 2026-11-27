import React from "react";
import { Button, InputField, Checkbox, NoticeBox } from "@dhis2/ui";
import { loadConfigMeta } from "../data/configMeta";
import {
  buildTemplates,
  generateTemplate,
  getMainProgramOptions,
  getRelatedTargets,
  templateKey,
} from "./relatedTemplates";
import {
  isMainProgramValid,
  isValidConfiguration,
  stageCount,
  validateStage,
} from "./validation";
import "./ConfigurationEditor.css";

import { TrackedEntityTemplateEditor } from "./TrackedEntityTemplateEditor.jsx";
import { RelationshipTypeSelect } from "./RelationshipTypeSelect.jsx";
import { Loader } from "../shared/Loader.jsx";
import i18n from "../locales/index.js";

export class ConfigurationEditor extends React.Component {
  constructor(props) {
    super(props);
    // Drop the pre-1.0.0 field so saving never writes the old format again
    // eslint-disable-next-line no-unused-vars
    const { relationshipTemplates, ...visualization } = props.visualization || {};
    this.state = {
      stage: props.visualization ? stageCount : 0,
      loading: true,
      meta: {},
      visualization: {
        name: "",
        selectedRTs: [],
        selectedTEs: [],
        teTemplates: [generateTemplate(0)],
        hideUnrelatedInstances: true,
        useBidirectionalArrows: false,
        ...visualization,
      },
    };
  }

  setLoading = (loading) => {
    this.setState({ loading });
  };

  componentDidMount() {
    loadConfigMeta(this.props.engine)
      .then((meta) => {
        this.setState({ loading: false, meta });
      })
      .catch((error) => {
        this.setState({ loading: false, error });
      });
  }

  updateStage = () => {
    this.setState((state) => {
      if (validateStage(state.visualization, state.meta, state.stage)) {
        return {
          stage: this.state.stage + 1,
        };
      }
    });
  };

  updateVisualization = (visualizationUpdate) => {
    this.setState((state) => {
      if (typeof visualizationUpdate === "function") {
        visualizationUpdate = visualizationUpdate(state.visualization);
      }
      return {
        visualization: {
          ...state.visualization,
          ...visualizationUpdate,
        },
      };
    });
  };

  onNameChange = (event) => {
    this.updateVisualization({
      name: event.value,
    });
    this.updateStage();
  };
  // Regenerates related templates (1+) from the main program and selected RTs
  rebuildTemplates = (visualization) => {
    const { programById, relationshipTypesInv } = this.state.meta;
    const main = visualization.teTemplates[0];
    const mainProgram = programById[main.program];
    const targets = mainProgram
      ? getRelatedTargets(mainProgram, visualization.selectedRTs, relationshipTypesInv, programById)
      : [];
    const templates = buildTemplates(main, targets, visualization.teTemplates);
    // Related templates may come from selected types this user can't read;
    // keep them instead of dropping them for everyone
    if (visualization.selectedRTs.some((id) => !relationshipTypesInv[id])) {
      const keys = new Set(templates.map(templateKey));
      visualization.teTemplates.slice(1).forEach((template) => {
        if (!keys.has(templateKey(template))) {
          templates.push({ ...template, id: templates.length });
        }
      });
    }
    return templates;
  };

  onRelationsChanged = (rels) => {
    this.updateVisualization((visualization) => {
      const next = { ...visualization, ...rels };
      if (
        !rels.selectedRTs.some(
          (rel) => this.state.meta.relationshipTypesInv[rel]?.bidirectional
        )
      ) {
        next.useBidirectionalArrows = false;
      }
      next.teTemplates = this.rebuildTemplates(next);
      return next;
    });
    this.updateStage();
  };

  onTemplateFieldChanged = (templateId, field, value) => {
    this.updateVisualization((visualization) => {
      const previous = visualization.teTemplates[templateId];
      const updated = { ...previous, [field]: value };

      if (templateId === 0 && field === "program") {
        const { programById } = this.state.meta;
        const newProgram = programById[value];
        updated.te = newProgram?.trackedEntityType?.id;
        // Follow the program name unless the user has renamed the template
        const previousName = programById[previous.program]?.displayName;
        if (!previous.name || previous.name === previousName) {
          updated.name = newProgram?.displayName || "";
        }
      }

      const next = {
        ...visualization,
        teTemplates: Object.assign([], visualization.teTemplates, {
          [templateId]: updated,
        }),
      };
      if (templateId === 0 && field === "program") {
        next.teTemplates = this.rebuildTemplates(next);
      }
      return { teTemplates: next.teTemplates };
    });
    this.updateStage();
  };

  render() {
    if (this.state.loading) {
      return <Loader fullscreen />;
    }

    if (this.state.error) {
      return (
        <div className="config-wrapper">
          <NoticeBox error title={i18n.t("Could not load programs and relationship types")}>
            {this.state.error.message}
          </NoticeBox>
          <Button onClick={() => this.props.onCancel()}>{i18n.t("Back")}</Button>
        </div>
      );
    }

    const { visualization, meta } = this.state;
    const mainTemplate = visualization.teTemplates[0];
    const mainProgramOptions = getMainProgramOptions(
      visualization.selectedRTs,
      meta.relationshipTypesInv,
      meta.programs
    );
    const mainProgramValid = isMainProgramValid(visualization, meta);
    // Keep the current selection listed even if it is no longer linked,
    // so the dropdown can show it together with the error
    if (
      mainTemplate.program &&
      !mainProgramValid &&
      meta.programById[mainTemplate.program]
    ) {
      mainProgramOptions.push(meta.programById[mainTemplate.program]);
    }
    const mainProgram = meta.programById[mainTemplate.program];
    const relatedTargets = mainProgram
      ? getRelatedTargets(mainProgram, visualization.selectedRTs, meta.relationshipTypesInv, meta.programById)
      : [];

    let teCards = visualization.teTemplates.map((template, index) => {
      const isMain = index === 0;
      const target = !isMain &&
        relatedTargets.find((t) => t.key === templateKey(template));
      return (
        <TrackedEntityTemplateEditor
          template={template}
          key={template.id}
          isMain={isMain}
          programOptions={mainProgramOptions}
          programById={meta.programById}
          teTypeById={meta.trackedEntityTypesInv}
          linkedBy={
            target
              ? target.rtIds.map((id) => meta.relationshipTypesInv[id].name)
              : []
          }
          programError={
            isMain && mainTemplate.program && !mainProgramValid
              ? i18n.t("This program is not linked by any selected relationship type")
              : undefined
          }
          onFieldChanged={this.onTemplateFieldChanged}
        />
      );
    });

    return (
      <div className="config-wrapper">
        <h2>{i18n.t("Configure Visualization")}</h2>
        <div>
          <h3>{i18n.t("Step 1")}</h3>
          <InputField
            placeholder={i18n.t("Unnamed Visualization")}
            label={i18n.t("Give your visualization a name")}
            value={this.state.visualization.name}
            onChange={this.onNameChange}
          />
        </div>
        {this.state.stage >= 1 ? (
          <div>
            <h3>{i18n.t("Step 2")}</h3>
            <p>{i18n.t("Select the relationships")}</p>
            <RelationshipTypeSelect
              {...this.state.visualization}
              onChange={this.onRelationsChanged}
              rts={this.state.meta.relationshipTypes}
            />
          </div>
        ) : null}
        {this.state.stage >= 2 ? (
          <div className="config-te-wrapper">
            <h3>{i18n.t("Step 3")}</h3>
            <p>
              {i18n.t(
                "Select the main program. Related programs are added automatically from the selected relationships."
              )}
            </p>
            <div className="config-te-cards">{teCards}</div>
          </div>
        ) : null}
        <div className="config-final-step">
          {this.state.stage >= 3 && (
            <>
              <h3>{i18n.t("Step 4")}</h3>
              <div className="config-checkbox">
                <Checkbox
                  checked={this.state.visualization.hideUnrelatedInstances}
                  onChange={({ checked }) =>
                    this.updateVisualization({
                      hideUnrelatedInstances: checked,
                    })
                  }
                  label={i18n.t("Hide instances with no relationships")}
                />
                <Checkbox
                  disabled={
                    !this.state.visualization.selectedRTs.some(
                      (rt) =>
                        this.state.meta.relationshipTypesInv[rt]
                          ?.bidirectional
                    )
                  }
                  checked={this.state.visualization.useBidirectionalArrows}
                  onChange={({ checked }) =>
                    this.updateVisualization({
                      useBidirectionalArrows: checked,
                    })
                  }
                  label={i18n.t("Use bi-directional arrows ( <---> )")}
                />
              </div>
            </>
          )}
          <Button
            primary={true}
            disabled={!isValidConfiguration(this.state.visualization, this.state.meta)}
            onClick={() => this.props.onSave(this.state.visualization)}
          >
            {i18n.t("Save")}
          </Button>
          <Button onClick={() => this.props.onCancel()}>{i18n.t("Cancel")}</Button>
        </div>
      </div>
    );
  }
}
