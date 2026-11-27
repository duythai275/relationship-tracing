# Relationship Tracing App

A tracked entity instance relationship visualization app for [DHIS2](https://dhis2.org).

An extensive user guide is available [in the docs folder](./docs). See the [changelog](./CHANGELOG.md) for what's new in each version.

![Relationship Map Screenshot](./docs/rel-map-screenshot.png)

## Background

The COVID-19 pandemic has challenged health systems around the globe in the first half of 2020 with its rapid spread across countries, affecting the lives and health of millions of people worldwide. Health authorities require rapid public health measures to contain the disease and reduce its negative impact. Quality health information has become the key to this entire process. 

Sri Lanka was one of the first countries to adopt DHIS2 for COVID-19 surveillance in the world. In the process of customizing DHIS2 for case-based surveillance in COVID-19, contact tracing was highlighted as a main requirement. The DHIS2 data model has significant capacity to cater to case-based surveillance and contact tracing with the DHIS2 tracker functionality. However, the Ministry of Health wanted to have a visualization for public health interventions as well as epidemiological investigations which could demonstrate the possible spread of disease across a cohort of cases and their contacts. Since the native DHIS2 did not have functionality to output this visualization, HISP Sri Lanka ventured into developing a DHIS2 custom web app which works within the DHIS2 instance.

The app was initially developed by @chathurawidanage of HISP Sri Lanka and was further modified to support the generic use case of relationship mapping in case-based surveillance by @amcgee of UiO with input from DHIS2 experts.

## Prerequisites

The relationship tracing in this app depends on the relationship model in DHIS2. Therefore, it is required to configure and add relationships in DHIS2 prior to obtaining outputs using this app.
- DHIS2 version 2.41 or later
- Existing tracker program/s with tracked entity instances registered in the system
- Relationship types between tracked entities, configured in DHIS2
- Relationships linking tracked entity instances

Optional, for the TEI card in the sidebar:
- Program attributes marked **Display in list** are shown on the card
- Data elements marked **Display in reports** are shown on the card, from the first event of the enrollment
- The relationship types' **from/to names** (for example "Has contact" / "Contact of") are used to describe each connection

## Installation

This app is available on [the DHIS2 App Hub](https://apps.dhis2.org/app/d98a5f71-92ed-4e49-a3d5-878d18af1b1f) and can also be installed directly from the App Management app in DHIS2 instances version 2.41 and above.

Visualizations saved with an earlier version of the app are converted to the new format automatically the first time they are opened.

## Using the app

### Create a visualization

1. Click **New Visualization** and give it a name.
2. Select the **relationship types** to show (relationships between tracked entities).
3. Select the **main program**, for example the cases program. The **related programs** (for example contacts) are added automatically from the other side of the selected relationship types. Set a name, a color and the label attributes for each.
4. Choose whether to hide TEIs without relationships and whether to draw bi-directional arrows, then **Save**.

### Explore the graph

- **Period** tab: select an **enrollment date range** (main program) and an **organisation unit**, then click **Update**. The graph shows the main program's TEIs enrolled in that period and the TEIs directly related to them. The filters are part of the URL, so you can share the link.
- **Legend**: the number of TEIs per program and of relationships per type. Each relationship type has its own line color.
- **Search** (top-left): find a TEI by any attribute value.
- **Click a node**: its cluster is highlighted and a card shows the TEI's UID, enrollment date, key attributes and data elements, and the TEIs it is linked to. **Show details** shows all attributes and opens the TEI in Capture.
- **Timeline** (top-right): play the network over enrollment dates to see how it grew.
- **Export** (top-right): the graph as an image (PNG), or the TEIs and relationships as CSV files. The CSV files contain personal data.

### Trace a person

From the **Trace** tab, enter a TEI's UID and the number of relationship levels to follow (default 2), or click **Trace all connections** on a TEI's card. The app follows every relationship type, ignoring the date range and organisation unit, and draws the traced person in the centre with one ring per level.

## Feedback & Bugs

We welcome feedback, suggestions, and collaboration to improve the app!  Any feedback or suggestions can be submitted as [GitHub Issues](https://github.com/chathurawidanage/cor-map/issues)

## Development

Install local dependencies with `yarn install`

You can start the application locally in development mode by running `yarn start`. Run the unit tests with `yarn test`.  The application should open on `localhost:3000` and present a dialog which allows you to select the target DHIS2 server and log in with credentials.

> NOTE: Login will fail if the domain `http://localhost:3000` isn't listed in the CORS whitelist for the given DHIS2 instance!  The CORS whitelist can be edited from the System Settings application, under the Access tab.  You can also use wildcards, for instance `http://localhost:*` if you'd like.

The server you select is "sticky", so the next time you visit `http://localhost:3000` it will use an active session for the selected server (if one exists).  To clear this, simply log out from the link in the Headerbar, return to `http://localhost:3000`, and log in to a different server.

### Project structure

The source is grouped by feature: each folder holds a feature's components, logic, state hooks, styles and tests.

```
src/
  pages/           one file per screen (start, configuration, visualization)
  data/            DHIS2 API access: queries, fetching, DataStore
  configuration/   creating and editing a visualization
  visualization/   the graph screen: graph/, sidebar/, search/, timeline/, export/, legend/, card/
  shared/          loader, link button, page layout
```

See [CLAUDE.md](./CLAUDE.md) for a detailed description of the architecture and data flow.

### Production Build

You can create a production build simply by running:

```
> yarn build
```

This creates a set of static files in `build/app` and also automatically generates a flat `.zip` file in `build/bundle` which can be uploaded directly to a DHIS2 instance using the App Management App, or uploaded to the [DHIS2 App Hub](https://apps.dhis2.org).
