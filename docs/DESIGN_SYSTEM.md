# Design system

The concept is a printed Western Cape road field guide translated into a live digital tool. It is calm, legible and provenance-first rather than a generic SaaS dashboard or government portal.

## Tokens

- Paper: `#fbfaf6`; white surface: `#fffefa`
- Asphalt navy: `#091d3d`; selected navy: `#102e58`
- Route cobalt: `#1559c6`; planned blue: `#2468b4`
- High-visibility amber: `#f5ad12`
- Closed red: `#c93d3d`; open green: `#238452`
- Concrete rule: `#c8cbd0`; muted ink: `#536073`
- Display typography: Bahnschrift Condensed / Arial Narrow fallback, uppercase and compact
- UI typography: Segoe UI / Arial fallback, 16–17px body at primary surfaces
- Geometry: 6–10px near-square corners, hairline rules, almost no elevation

## Component families

Quiet header, route shield, search field, segmented date views, labelled selects, open status rows with vertical semantic rails, Leaflet map markers, provenance stamp, detail panel/bottom sheet, safety banner, review queue/inspector and compact widget.

The application does not use hero eyebrows, bento grids, glass, gradients, stock photography, fake live metrics or decorative traffic imagery.

## Responsive model

Desktop preserves the approximately 56/44 map/list workspace. At 760px and below the app becomes list-focused with a shallow map preview and a fixed detail sheet. Controls retain large tap targets and the review inspector stacks below its queue.
