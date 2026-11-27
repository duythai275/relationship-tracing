# Relationship Tracing

A [DHIS2](https://dhis2.org) app that shows the relationships between tracked entities (TEIs) as an interactive network graph: for example cases and their contacts, how clusters form, and how a chain of transmission spreads over time.

![Relationship Tracing screenshot](./docs/rel-map-screenshot.png)

## Features

- **Network graph** of a main program's TEIs (for example cases) and the TEIs related to them (for example contacts), filtered by enrollment period and organisation unit.
- **Trace a person**: everyone connected to one TEI, through any relationship type, up to the number of levels you choose.
- **Timeline**: play the network over enrollment dates and watch it grow.
- **TEI card**: click a node to see its UID, enrollment date, key attributes and data elements, and the people it is linked to.
- **Search** any attribute value, **cluster focus**, colored lines per relationship type, and a legend with counts.
- **Export** the graph as an image (PNG), or the TEIs and relationships as CSV files.
- Shareable links: the filters and the trace are part of the URL.

See the [changelog](./CHANGELOG.md) for what changed in each version.

## Requirements

- **DHIS2 2.41 or later.** The app uses the tracker API (`tracker/trackedEntities`).
- One or more **tracker programs** with registered TEIs.
- **Relationship types** between tracked entities, configured in DHIS2, and relationships recorded between TEIs.

Optional settings in DHIS2 that the app uses:

| Setting | Where | Used for |
|---|---|---|
| **Display in list** | Program → attributes | Attributes shown on the TEI card |
| **Display in reports** | Program stage → data elements | Data elements shown on the TEI card (from the first event of the enrollment) |
| **From/to name** | Relationship type | How a connection is described on the card, for example "Has contact" / "Contact of" |
| **Related program** | Program | Used as the related program when a relationship type only names a tracked entity type |

## Installation

Install the app from the [DHIS2 App Hub](https://apps.dhis2.org) through the App Management app, or build it yourself (see [Development](#development)) and upload the `.zip` file in App Management.

### Upgrading from version 0.x

- Saved visualizations are **converted to the new format automatically** the first time they are opened. If the app cannot find a main program for an old visualization, it asks you to edit it and select one.
- Links saved with the old per-program dates no longer work; select the period again.
- Version 1.0.0 requires DHIS2 2.41 or later.

## User guide

### Key concepts

- **Main program**: the program you start from, for example the cases program. The period and organisation unit filters apply to it.
- **Related programs**: added automatically from the selected relationship types: the program on the other side of each type that involves the main program (for example contacts). Each has its own color.
- **Other program** (grey nodes): related TEIs that are not enrolled in any of the visualization's programs. They mostly appear in trace mode, which follows every relationship type.
- **Period view**: the graph for a date range and an organisation unit.
- **Trace mode**: the graph around one TEI, ignoring the date range and organisation unit.

### Create a visualization

1. On the start page, click **New Visualization** and give it a name.
2. Select the **relationship types** to show.
3. Select the **main program**. The related programs are added automatically and list the relationship types that link them. For each program, set a name, a color and, optionally, the attributes shown as the node label.
4. Choose whether to **hide TEIs without relationships** and whether to draw **bi-directional arrows**, then click **Save**.

To change a visualization later, open it and click **Edit**.

### Period view

In the sidebar's **Period** tab, select an **enrollment date range** and an **organisation unit**, then click **Update**.

How the data is loaded:

1. The **main program's TEIs** enrolled in the date range, in the organisation unit or below it, with any enrollment status (at most 3,000).
2. The TEIs **one relationship away** from them, through the selected relationship types, **whatever their enrollment date or organisation unit**.

Main program TEIs that match the filter have a **thin dark ring**. Main program TEIs without the ring are only shown because they are related to one that matches (for example a case enrolled before the period); the legend counts them separately.

### Working with the graph

- **Click a node** to focus its cluster: everything connected to it stays visible and the rest fades. Press **Esc** or click empty space to clear.
- The **TEI card** in the sidebar shows:
  - the TEI's **UID** (with a Copy button) and enrollment date,
  - the program attributes marked **Display in list**,
  - the data elements marked **Display in reports** from the first event of the enrollment (not shown when that event's stage is repeatable),
  - the **connections**: the TEIs it is linked to and how; click one to jump to it.
- Card buttons: **Show details** (all attributes, and **Open in Capture**), **Zoom to cluster**, and **Trace all connections**.
- **Search** (top-left) finds TEIs in the graph by any attribute value.
- The **legend** (bottom-right) shows the number of TEIs per program and of relationships per type. Each relationship type has its own line color.

### Trace a person

Open the sidebar's **Trace** tab, enter a TEI's **UID** and the number of **relationship levels** (1 to 5, or all; default 2), and click **Trace**. You can also click **Trace all connections** on a TEI's card.

- The app follows **every** relationship type between tracked entities, not only the visualization's, and ignores the date range and organisation unit.
- The traced person is in the centre, highlighted in red, with one ring per level.
- Relationship types that are not in the visualization get their own colors in the legend.
- Switch the layout with **Rings | By date** (top-right):
  - **Rings**: the traced person in the centre, one ring per relationship level.
  - **By date**: each TEI at its enrollment date, one row per TEI with the earliest at the top, so you can see where a chain starts and ends. With the timeline open, a dashed line marks the slider's date.
- Tick **Main program only** (under the layout switch) to show only the main program's TEIs (for example the cases) and the traced person. Contacts and other people stay visible only where they link two cases, so the chain doesn't break.
- Click the **Period** tab, or **Back to period view**, to leave trace mode.

### Timeline

Click **Timeline** (top-right) to open the timeline bar.

- **Play** the network over enrollment dates at 1×, 2× or 4× speed, or move the slider to any date.
- TEIs appear on their enrollment date; a relationship appears when both its TEIs are shown.
- Steps are one day, one week or one month, depending on the length of the period.
- The legend counts follow the timeline. Works in the period view and in trace mode.

### Export

Click **Export** (top-right):

- **Image (PNG)**: the graph as shown, with the legend.
- **TEIs (CSV)**: program, role, number of relationships, cluster number and size, and all attributes.
- **Relationships (CSV)**: relationship type and both TEIs.

The CSV files contain personal data: store and share them accordingly.

### Sharing links

The filters and the trace are part of the page address, so a copied link opens the same graph:

- Period view: `#/visualization/<id>?startDate=2026-01-01&endDate=2026-01-31&ou=<org unit UID>`
- Trace mode: `...&tei=<TEI UID>&hops=2`

### Limits and messages

| Message | Meaning |
|---|---|
| *Showing 3,000 of N instances…* | More than 3,000 main program TEIs match the filter. Select a shorter period or a smaller organisation unit. |
| *Too many instances to draw…* | The graph would have more than 10,000 TEIs. |
| *N related instances could not be loaded…* | Related TEIs you cannot access, usually because of sharing or organisation unit access. |
| *Stopped after N levels…* | A trace would have more than 10,000 TEIs; the levels found so far are shown. |

## Feedback & Bugs

Feedback, suggestions and bug reports are welcome as [GitHub Issues](https://github.com/duythai275/relationship-tracing/issues).

## Development

```bash
yarn install     # install dependencies
yarn start       # development server at http://localhost:3000
yarn test        # unit tests
yarn build       # production build
```

`yarn start` opens a dialog to select the DHIS2 server and log in. The server you select is remembered; log out from the header bar to switch to another server.

> **Note:** login fails unless `http://localhost:3000` is in the DHIS2 instance's CORS allowlist (System Settings → Access). Wildcards such as `http://localhost:*` work too.

`yarn build` creates static files in `build/app` and a `.zip` file in `build/bundle` that can be uploaded in the App Management app or to the [DHIS2 App Hub](https://apps.dhis2.org).

### Project structure

The source is grouped by feature: each folder holds a feature's components, logic, state hooks, styles and tests (`__tests__/`).

```
src/
  pages/           one file per screen: start, configuration, visualization
  data/            DHIS2 API access: queries, fetching, DataStore
  configuration/   creating and editing a visualization
  visualization/   the graph screen: graph/, sidebar/, search/, timeline/, export/, legend/, card/
  shared/          loader, link button, page layout
```

See [CLAUDE.md](./CLAUDE.md) for a detailed description of the architecture and data flow.

Visualizations are stored in the DHIS2 DataStore, namespace `CONTACT_TRACING_APP`.

## Background

The COVID-19 pandemic challenged health systems around the globe in 2020. Health authorities needed rapid public health measures to contain the disease, and quality health information was key to this process.

Sri Lanka was one of the first countries to adopt DHIS2 for COVID-19 surveillance. Contact tracing was a main requirement, and the Ministry of Health wanted a visualization for public health interventions and epidemiological investigations that could show the possible spread of disease across a cohort of cases and their contacts. As DHIS2 did not have this functionality, HISP Sri Lanka developed this app to run within DHIS2.

The app was initially developed by @chathurawidanage of HISP Sri Lanka and was then generalised to relationship mapping in case-based surveillance by @amcgee of UiO, with input from DHIS2 experts. Version 1.0.0 was redesigned by Thai Nguyen.

## Authors

- **Thai Nguyen**, author and maintainer
- **Chathura Widanage**, original author (HISP Sri Lanka)
- **Austin McGee**, contributor (UiO)
