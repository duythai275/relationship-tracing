# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
yarn install        # Install dependencies
yarn start          # Dev server at localhost:3000
yarn build          # Production build → build/app/ (static) + build/bundle/ (zip)
yarn test           # Run tests
```

Build tooling is `@dhis2/cli-app-scripts` v12 (Vite). The zip in `build/bundle/` can be uploaded directly to DHIS2 App Management or the DHIS2 App Hub. Tests use Jest and live in a `__tests__/` folder next to the code they test (shared test data in `__fixtures__/` folders).

**Local dev requirement**: `http://localhost:3000` must be in the DHIS2 instance's CORS whitelist (System Settings → Access tab) before the app can authenticate.

**DHIS2 version**: 2.41+ only. All TEI data comes from the new tracker API (`tracker/trackedEntities`); there is no support for the old `trackedEntityInstances` API.

## Architecture

This is a DHIS2 web app that visualizes tracked entity instance (TEI) relationships as a network graph. It runs inside a DHIS2 instance and has no backend of its own.

### Source layout

Grouped by feature: a feature's component, logic, hook, CSS and tests live in one folder.

```
src/
  App.jsx  App.css  locales/
  pages/           StartPage (+ VisualizationList), ConfigurationPage, VisualizationPage
  data/            DHIS2 access: queries.js, lookup.js (ID lookups, OTHER_GROUP, maxGraphSize),
                   fetchPeriodData.js, fetchTraceData.js, normalizeTEI.js, configMeta.js,
                   useDataStore.js, useRelationshipTypes.js
  configuration/   config editor, relatedTemplates.js, migrateVisualization.js, validation.js
  visualization/
    Visualization.jsx        wires the graph, overlays and card together
    VisualizationAlerts.jsx  status/warning bars; VisualizationTopbar.jsx
    url.js                   parseQuery / stringifyQuery / parseTrace / isUid
    describeTei.js           program + role of a TEI (card, CSV)
    graph/     NetworkGraph, createVisJsConfig, traceLayout, clusters, useGraphData
    sidebar/   VisualizationSidebar (Period | Trace tabs), VisualizationFilters, OrgUnitSelect, TraceForm
    search/    GraphSearch, searchTEIs
    timeline/  TimelineBar, TimelineButton, timeline.js, useTimeline
    export/    ExportMenu, exportGraph.js, useGraphExport
    legend/    Legend, legendItems.js
    card/      FocusedTeiCard (portal + data), TEICard, TEIDetailsModal, cardContent.js, useTeiCardDetails
  shared/          Loader, LinkButton, layouts/
```

### Routing (`src/App.jsx`)

Four routes using HashRouter:
- `/` — `StartPage`: list saved visualizations from DataStore
- `/new` — `ConfigurationPage`: create a new visualization config
- `/visualization/:id` — `VisualizationPage`: render the graph
- `/visualization/:id/edit` — `ConfigurationPage`: edit existing config

### Visualization config object

Persisted to the DHIS2 DataStore, namespace `CONTACT_TRACING_APP`, one key per visualization (`src/data/useDataStore.js`):
```js
{
  id, name: string,
  selectedRTs: string[],           // TEI <-> TEI relationship type IDs only
  selectedTEs: string[],           // tracked entity types of the selected RTs
  teTemplates: [{                  // [0] = main program, [1+] = related programs
    id, name, color,
    program,                       // program ID, or null for "any program of this TE type"
    te,                            // tracked entity type ID
    useLabel, labelAttributes[],   // attribute IDs shown as node label
    useIcon
  }],
  hideUnrelatedInstances: bool,
  useBidirectionalArrows: bool
}
```

- `teTemplates[0]` is the **main program**, chosen by the user. Templates 1+ are **derived** from the selected relationship types (`src/configuration/relatedTemplates.js`): the other side of every selected type that touches the main program. A constraint with only a TE type falls back to the main program's `relatedProgram`, otherwise becomes a TE-only template. Users can't add/delete templates; rebuilding keeps name/color/labels of templates whose program is still present.
- **Legacy configs** (pre-1.0.0, recognised by a `relationshipTemplates` field) are converted by `src/configuration/migrateVisualization.js` when loaded and written back to the DataStore. If no main program can be found, `VisualizationPage` asks the user to edit the visualization.

### Filters and URL

The date range (main program enrollment date) and org unit (with descendants) are not saved in the config. They live only in the URL: `#/visualization/:id?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&ou=<uid>`. The URL is the single source of truth (`parseQuery` / `stringifyQuery` in `src/visualization/url.js`); all three params are required. The filter form is `sidebar/VisualizationFilters.jsx` + `sidebar/OrgUnitSelect.jsx`.

### Trace mode

`?tei=<uid>&hops=<1-5|all>` in the URL (`parseTrace` in `src/visualization/url.js`, default 2 hops) switches the graph to the TEIs connected to one TEI up to that many levels, through **all** TEI <-> TEI relationship types, ignoring the date range and org unit (period params stay in the URL for "Back to period view"). Started from the sidebar's Trace tab (`sidebar/TraceForm.jsx`, UID input; `sidebar/VisualizationSidebar.jsx` has Period | Trace tabs, one form at a time, opening Period leaves trace mode) or the "Trace all connections" button on the TEI card. `fetchTraceData` (`src/data/fetchTraceData.js`) fetches level by level (`getPassesWithTypes` adds every TE type not used by a template, as `OTHER_GROUP`) and stops before a level that would exceed `maxGraphSize` (`truncated`). In `createVisJsConfig(viz, data, trace)` unselected types get the next palette colors (`edgeTypes`, passed to the legend), unrelated TEIs are never hidden and the traced TEI is highlighted (red border + glow, fixed larger size). Trace mode has two layouts, switched by a `SegmentedControl` (Rings | By date, local state `traceLayout` in `Visualization.jsx`, 4th argument of `createVisJsConfig`): **rings** (radial tree around the traced TEI, `graph/traceLayout.js`; `NetworkGraph` draws the dashed rings via the `rings` prop) and **by date** (`graph/timelineLayout.js`: x = enrollment date from `getNodeDates`, one row per TEI sorted by date then distance from the traced TEI, curved horizontal edges; `NetworkGraph` draws shaded rows, the date grid and a dashed line at the timeline slider's date via `timelineAxis` / `currentDate`, and adds the date under each label from `node.timelineDate`, so `node.label` stays plain). Falls back to rings when no TEI has a date. Top-right tools (`.graph-tools` in `Visualization.jsx`/`.css`, all 28px high; the switch is shrunk by a CSS override): row 1 = [Rings | By date] (trace only), Timeline, Export; row 2 (trace only) = the Main program only checkbox (`.graph-tools-checkbox`); in trace mode the timeline bar moves down (`.graph-tools-trace ~ .timeline-bar`). The **Main program only** checkbox (state `mainProgramOnly` in `Visualization.jsx`) filters the loaded trace with `graph/mainProgramChain.js` before building the graph: main program TEIs and the traced TEI, plus every TEI on their shortest path back to the traced TEI (so linking contacts stay); everything downstream (legend, search, card, timeline, export) sees only the kept TEIs.

### Data flow for graph rendering

1. **`fetchPeriodData`** (`src/data/fetchPeriodData.js`, ID lookups shared with trace mode in `src/data/lookup.js`; loaded by `graph/useGraphData.js`):
   - Main program TEIs, filtered by enrollment date and org unit (`orgUnitMode=DESCENDANTS`), all statuses. Capped at 3000 (`teiQueryMaxSize`); `totalPages=true` gives the real total for the warning.
   - **One hop**: IDs at the other end of selected relationships that weren't fetched are loaded by ID (batches of 50, max 6 requests in flight): all template programs at once, then all TE types at once for the IDs still missing (template types plus the `selectedTEs` of the selected relationship types, via `getPassesWithTypes`); a TEI found by several programs gets the earliest template's group (main first). TEIs not enrolled in any template program go to `OTHER_GROUP` (grey nodes). IDs still not found count as `missingCount` (usually no access).
   - Main program TEIs get `inFilter: true` when they came from the filtered request, `false` when they were only fetched because they are related (enrolled outside the period / org unit). In the graph, in-filter main TEIs have a thin dark ring (`inFilterBorderColor`); the legend splits the main program into "in the filter" / "related, outside the filter" (`IN_FILTER` / `OUTSIDE_FILTER` counts via `countTei`); card and CSV role say "Main program, related, outside the filter". Trace mode leaves `inFilter` undefined.
   - Returns `tooLarge` instead of fetching when the graph would exceed 10,000 nodes.
   - Responses are normalized by `src/data/normalizeTEI.js`.
2. **`createVisJsConfig`** (`src/visualization/graph/createVisJsConfig.js`): builds vis-network `nodes`/`edges`. Only selected relationship types, one edge per relationship ID, node size = in + out degree, color/label from the node's template. Edges are colored per relationship type (`edgePalette`, in `selectedRTs` order) and counted in `edgeStats`.
3. **`NetworkGraph`** (`src/visualization/graph/NetworkGraph.jsx`): renders with `vis-network` directly. Period view: forceAtlas2Based with `avoidOverlap: 1` (nodes don't overlap), physics frozen after stabilization. Trace mode: fixed positions from `graph/traceLayout.js` (radial tree around the traced TEI, one ring per hop), no physics. `legend/Legend.jsx` shows Main / Related / Other program counts and a Relationships section (color + edge count per type). Clicking a node focuses its connected cluster (`graph/clusters.js`, others faded) and shows the card in the sidebar (`card/FocusedTeiCard.jsx`, portal into `#tei-card-slot`); `search/GraphSearch.jsx` searches all attribute values of drawn TEIs (`search/searchTEIs.js`). `export/ExportMenu.jsx` + `export/useGraphExport.js` export the graph as PNG (canvas as on screen + legend drawn on it, items from `legend/legendItems.js`) and drawn TEIs / relationships as CSV (`export/exportGraph.js`, UTF-8 with BOM, cluster numbers from `getClusterIndex`).

### TEI card

`card/TEICard.jsx` (sidebar, focused node; data assembled by `card/FocusedTeiCard.jsx`) shows: UID + Copy, enrollment date (template program; for other programs every program + date), attributes marked **Display in list** in the program, data elements marked **Display in reports** from the **first event** of the enrollment (earliest `occurredAt`, scheduled/skipped ignored; nothing shown if that event's stage is repeatable), and the directly linked TEIs (`fromToName`/`toFromName` of the relationship type, click jumps to them, first 5 then "+N more"). Program settings (`programCardMetaQuery`, cached per program for the session) and the TEI's events (`teiEventsQuery`) load on click via `card/useTeiCardDetails.js`; formatting and selection logic in `card/cardContent.js`. The card's program is the node's template program, else the TEI's first enrollment.

### Timeline

Period and trace views. The **Timeline** button (top-right, next to Export) (`timeline/TimelineButton.jsx`) opens `timeline/TimelineBar.jsx` (top-centre: play/pause, prev/next, slider, 1×/2×/4×); state in `timeline/useTimeline.js`. `timeline/timeline.js`: each drawn TEI's date is its enrollment date (`enrolledAt`, fetched with `enrollments[program,enrolledAt]`, earliest per program in `normalizeTEI`) in its template's program, else its earliest enrollment; TEIs without one take the earliest date of linked TEIs, or are always shown. Steps are 1 day (≤ ~3 months), 7 days (≤ 2 years) or 30 days, always ending on the last date. TEIs after the slider date are **hidden** in place (`visibleIds` prop of `NetworkGraph`, diffed updates, layout unchanged). Legend counts and PNG legend follow the timeline (`getVisibleStats`); picking a hidden TEI in search moves the slider to its date. Closing the bar shows everything. The Timeline button is disabled until `NetworkGraph` reports its layout done (`onLayoutDone`).

### DHIS2 integration

- **Data queries**: `@dhis2/app-runtime` — use `useDataEngine()` hook or `useDataQuery()`. Query definitions live in `src/data/queries.js`. Configuration metadata (programs, relationship types, TE types) is loaded by `src/data/configMeta.js`.
- **Persistence**: DataStore via `src/data/useDataStore.js` (own hooks, not `@dhis2/app-service-datastore`).
- **UI components**: `@dhis2/ui` component library throughout.

### i18n

Translations are in `i18n/` (English `.pot` source, French `.po`). Import the singleton: `import i18n from '../../locales'` and use `i18n.t('...')`. Don't put `:` inside a key (it's the i18next namespace separator); pass `interpolation: { escapeValue: false }` when interpolating plain text.
