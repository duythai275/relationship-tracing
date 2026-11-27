# Changelog

## Unreleased

### Trace a person

- New **By date** layout in trace mode (switch **Rings | By date**): each TEI is placed at its enrollment date, one row per TEI with the earliest at the top, with a date grid and curved arrows. It shows at a glance where a chain starts and ends, for example A → B → C (traced) → D. The timeline slider draws a dashed line at its date.
- **Main program only** checkbox in trace mode: shows only the main program TEIs and the traced person. Related or other-program TEIs stay visible only where they link cases (for example a contact between two cases), so chains don't break.

## 1.0.0

A redesign of how visualizations are configured and loaded, plus new tools to explore and trace the network.

### Breaking changes

- **DHIS2 2.41 or later is required.** All data now comes from the new tracker API (`tracker/trackedEntities`); the old `trackedEntityInstances` API is no longer used.
- **New visualization format.** A visualization now has one **main program**; the related programs are derived from the selected relationship types. Visualizations saved with an earlier version are converted automatically the first time they are opened. If no main program can be found, the app asks you to edit the visualization and select one.
- Only relationship types between two tracked entities are supported (not relationships to events or enrollments).

### Configuration

- Select the relationship types, then the **main program**. Related programs are added automatically from the other side of each selected relationship type, keeping their name, color and label settings when you change the selection.
- Clearer errors when programs or relationship types cannot be loaded, or when saving fails.

### Filters

- One **enrollment date range** for the main program and an **organisation unit** (including the units below it), replacing the per-program dates.
- Filters are kept in the URL, so a link opens the same graph, and the browser's Back button works.

### Graph

- Loads the main program's TEIs and the TEIs **one relationship away**, from any program or tracked entity type. TEIs enrolled in other programs are shown in grey.
- Shows the real number of TEIs when the main program has more than 3,000 in the period, and stops before drawing more than 10,000 TEIs.
- **Edge colors per relationship type**, with a Relationships section in the legend (color and count per type).
- Nodes no longer overlap.
- **Search** any attribute value of the TEIs in the graph and jump to the result.
- **Click a node** to focus its cluster (everything connected to it); the rest of the graph fades. Press Esc or click empty space to clear.

### TEI card

Clicking a node opens a card in the sidebar with:

- the TEI's UID (with a Copy button) and enrollment date,
- the program attributes marked **Display in list**,
- the data elements marked **Display in reports** from the first event of the enrollment (not shown when that event's stage is repeatable),
- the TEIs it is directly linked to, named with the relationship type's from/to names; click one to jump to it,
- **Show details** (all attributes, Open in Capture), **Zoom to cluster** and **Trace all connections**.

### Trace a person

- New **Trace** tab in the sidebar: enter a TEI's UID and a number of relationship levels (1 to 5, or all, default 2), or click **Trace all connections** on a TEI's card.
- Follows **all** relationship types between tracked entities, ignoring the date range and organisation unit.
- Shown as rings around the traced person (one ring per level), with the traced person highlighted.
- Trace links can be shared (`?tei=<uid>&hops=<levels>`).

### Timeline

- **Timeline** button: play the network over enrollment dates and watch it grow, at 1×, 2× or 4× speed, or move the slider to any date.
- Works in both the period view and trace mode; the legend counts follow the slider.

### Export

- **Image (PNG)** of the graph as shown, with the legend.
- **TEIs (CSV)** with program, role, relationship count, cluster number and size, and all attributes.
- **Relationships (CSV)** with the relationship type and both TEIs.

### Under the hood

- Upgraded to React 18, `@dhis2/ui` 10 and `@dhis2/cli-app-scripts` 12 (Vite).
- Faster loading: related TEIs are fetched in parallel batches.
- Source code reorganised by feature (`pages/`, `data/`, `configuration/`, `visualization/<feature>/`, `shared/`), with tests next to the code they test.
- Unit tests for the data, layout, timeline and export logic (`yarn test`).
