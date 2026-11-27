import i18n from "../../locales";
import { OTHER_GROUP } from "../../data/lookup";
import {
  getEdgeColors,
  inFilterBorderColor,
  IN_FILTER,
  otherGroupColor,
  OUTSIDE_FILTER,
} from "../graph/createVisJsConfig";

// Legend entries, shared by the legend overlay and the PNG export:
// [{ key, role, symbol: 'circle' | 'line', color, borderColor, text }]. `role` is the
// heading shown above an entry. edgeTypes: the relationship types drawn, in
// color order (defaults to the selected types).
export const getLegendItems = ({ visualization, stats = {}, edgeStats = {}, edgeTypes, relationshipTypeNames = {} }) => {
    const programItems = visualization.teTemplates.map((template, index) => ({
        key: index,
        role: index === 0 ? i18n.t("Main program") : i18n.t("Related program"),
        symbol: "circle",
        color: template.color,
        text: `${template.name} (${stats[index] || 0})`,
    }));
    // Period view: main program split into TEIs in the filter (dark ring) and
    // TEIs only drawn because they are related
    if (stats[IN_FILTER] !== undefined || stats[OUTSIDE_FILTER] !== undefined) {
        const main = visualization.teTemplates[0];
        const mainItems = [{
            ...programItems[0],
            borderColor: inFilterBorderColor,
            text: i18n.t("{{program}}, in the filter ({{number}})", {
                program: main.name,
                number: stats[IN_FILTER] || 0,
                interpolation: { escapeValue: false },
            }),
        }];
        if (stats[OUTSIDE_FILTER]) {
            mainItems.push({
                ...programItems[0],
                key: OUTSIDE_FILTER,
                role: undefined,
                text: i18n.t("{{program}}, related, outside the filter ({{number}})", {
                    program: main.name,
                    number: stats[OUTSIDE_FILTER],
                    interpolation: { escapeValue: false },
                }),
            });
        }
        programItems.splice(0, 1, ...mainItems);
    }
    programItems.push({
        key: OTHER_GROUP,
        role: i18n.t("Other program"),
        symbol: "circle",
        color: otherGroupColor,
        text: `${i18n.t("Enrolled in other program")} (${stats[OTHER_GROUP] || 0})`,
    });

    const types = edgeTypes || visualization.selectedRTs;
    const edgeColors = getEdgeColors(types);
    const relationshipItems = types.map((id, index) => ({
        key: `rt-${id}`,
        role: index === 0 ? i18n.t("Relationships") : undefined,
        symbol: "line",
        color: edgeColors[id],
        text: `${relationshipTypeNames[id] || id} (${edgeStats[id] || 0})`,
    }));

    return [...programItems, ...relationshipItems];
};
