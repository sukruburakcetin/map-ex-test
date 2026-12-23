# Mapillary Explorer

Mapillary Explorer adds street-level imagery to an ArcGIS Experience Builder map. Select a capture on the map to see what the street looks like and move through nearby captures. It can help you review an area remotely, compare imagery from different dates, and record observations.

The **widget** is a panel you add to an Experience Builder app. People opening an app that already includes the widget can use it in their browser. App builders install the widget in Developer Edition and connect it to a Map widget.

## Start here

Browse the [documentation website](https://sukruburakcetin.github.io/map-ex-test/) when GitHub Pages is enabled for this repository. The [Markdown documentation index](docs/README.md) is available from the source checkout.

| I want to | Go to |
| --- | --- |
| Try Street Coverage or Point Cloud | [Street Coverage](docs/user-guide/street-coverage.md) · [Illustrated Point Cloud guide](docs/user-guide/point-cloud.md) |
| Open imagery, use filters, or save a note | [Use the widget](docs/user-guide/README.md) |
| Install the widget and open my first capture | [Getting started](docs/getting-started.md) |
| Fix an installation or runtime problem | [Troubleshooting](docs/troubleshooting.md) |
| Make my first contribution | [Contributing](CONTRIBUTING.md) |
| Customize or maintain Mapillary Explorer | [Customize and maintain the widget](docs/widget-development.md) |
| Review, deploy, or update the widget | [Publisher guide](docs/publishing.md) |
| Upgrade an existing deployment | [5.0 migration guide](docs/releases/5.0-migration.md) |

## What you can do

- Browse street-level captures and filter coverage. Compare dates where nearby historical imagery is available.
- Inspect detected traffic signs and objects and capture information.
- Record Local notes. Administrators can also configure Enterprise notes or shared workspaces.
- Explore Overture Places when the administrator configures a Places source. Some analysis tools depend on the active map, settings, and external services.



## Status and participation

Mapillary Explorer 5.0 targets Experience Builder Developer Edition **1.22**. Esri recommends Node.js 26 and pnpm 11 for this release. The maintainer reports a successful 1.22 smoke test with the documented dependency pins. [Release status](docs/releases/README.md) · [Installation](docs/installation.md#1-check-the-requirements) · [Host acceptance](docs/development/exb-1.22-validation.md)

Help by testing a workflow, improving a guide, reviewing a translation, or submitting a focused change. [Contribution guide](CONTRIBUTING.md) · [Support](SUPPORT.md) · [Community standards](CODE_OF_CONDUCT.md)

Mapillary Explorer is distributed under the [MIT License](LICENSE). Bundled assets carry their own [third-party notices](THIRD_PARTY_NOTICES.md).

The public project has a video example of the widget in an Experience Builder app. The 5.0 interface may differ. [Watch the public demo](https://www.youtube.com/watch?v=5LGTJHSNFa8)
