# QA record

## Verified 2026-08-10 — guarded agent workflow and Cloud Run container

- Web gates passed: lint, production build, 31/31 Vitest tests across 9 files, 95-record data validation, six monitor states with zero live queue items, and a production dependency audit with zero vulnerabilities.
- Agent gates passed: 11/11 deterministic Python tests and a clean Python dependency check. Coverage includes the seven-step run, exact SHA-256 evidence verification, quote/status validation, traversal rejection, queue-only writes, repeated runs, forbidden safety language, runtime gating for API-key and Vertex configurations, secret non-echo, fail-closed UI reporting and proof that the reviewed public dataset remains byte-for-byte unchanged.
- The Google ADK integration is pinned to `google-adk==2.6.3`, declares `gemini-3.5-flash`, emits the structured candidate schema and has a deterministic no-key substitute for local verification.
- The final Linux `amd64` container rebuilt successfully after the dual-mode UI brick at 153,108,575 bytes. Local container smoke checks passed for `/healthz`, the deterministic demo API, runtime lock on the live endpoint, a seven-step completed run, one untrusted candidate, unchanged publication hash and the `/agent` interface.
- Raiden's Chrome verified the real container on desktop and at 430×932. Chrome testing found and drove fixes for an empty-run shape mismatch and mobile horizontal overflow; the final bundle showed seven completed steps, the human review gate, no overflow and zero current-bundle console errors.
- One bounded live free-tier Gemini Developer API run passed at `2026-08-10T09:50:22Z`: Google ADK 2.6.3 and `gemini-3.5-flash` produced one structured candidate from synthetic evidence, all seven workflow steps completed, and the reviewed dataset SHA-256 remained `e63cbdad8b4ef7daf98e7194ca926fd4fb0ef25e501f79844e28e3bba0ad19e7` before and after. The runtime-only key was cleared and a credential scan found no key material in the receipt or run evidence.
- Live probing exposed and fixed three ADK/GenAI compatibility defects that mock mode could not: root-agent mode must be `chat`, non-string `Literal` values are not supported in response schemas, and Gemini Developer API rejects `additional_properties`. Regression coverage now constructs the real runner and recursively validates the transformed Google response schema.
- Cloud Run revision `is-the-road-open-wc-00004-nxq` serves 100% of traffic from `africa-south1`. Chrome run `agent-20260810120751532` used Google ADK plus Gemini 3.5 Flash on Vertex AI, completed seven steps, produced one untrusted unpublished candidate, and left the reviewed dataset unchanged. `GOOGLE_API_KEY` is not mounted in the service.
- The Agent Activity screen now exposes separate deterministic and runtime-gated live Gemini controls. In the no-key production container, Chrome at 1920×945 showed the live control disabled with an explicit lock message; the deterministic control completed all seven steps, displayed one unpublished candidate and an unchanged dataset guard with zero console warnings/errors. Chrome also found and drove the footer correction from stale v0.1.0 to v0.2.0. The earlier 430×932 Agent Activity layout remains the mobile baseline; the current Chrome-control surface did not expose viewport emulation for a fresh dual-button mobile rerun.

## Automated gates

Run from the project root:

```powershell
npm run lint
npm run test:run
npm run data:publish-reviewed
npm run data:validate
npm run build
npm audit --audit-level=high
```

## Verified 2026-08-09 — reviewed-source release

- Publisher verified every retained SHA-256 evidence hash and emitted 95 unique reviewed records: 49 Closed, 21 Partial, 20 Open and 5 Planned.
- Vitest passed 14/14 tests across expiry/history, unknown-end handling, weekend overlap, normalization, validation, filtering, confidence/provenance, reviewed-snapshot integrity and the core interaction flow.
- In-app Browser desktop: 1536×1024 production preview at `http://127.0.0.1:4174/`; Now showed 94 non-expired reports, Closed 49, Planned 4 and History 1.
- Search: `MR191` returned one record; selecting it opened Franschhoek Pass with the correct WCG source URL, explicit date uncertainty, approximate-coordinate disclosure, three provenance events and the no-route-safety disclaimer.
- Weekend: 94 overlapping unknown-end/current reports and matching map markers. The overlap calculation treats unknown ends as open-ended rather than collapsing them to the start instant.
- Widget: Cape Town with `limit=4` showed four reviewed reports, source attribution, backlink and safety disclaimer. Embed code derives its origin from the running site.
- Mobile: 430×932 with `innerWidth=430`, `scrollWidth=415`; collapsed filters, six-link navigation, MR191 search, touch-sized rows and a fixed selection-driven detail sheet all worked.
- Accessibility smoke audit: one page-level H1, no unnamed buttons, no images without alternative text, visible focus treatment and no inspected console warnings/errors.

Final screenshots: `../../screenshots/reviewed-home-final.png`, `../../screenshots/mobile-reviewed-home-final.png`, `../../screenshots/mobile-reviewed-detail-final.png`, and `../../screenshots/weekend-reviewed-final.png`.

## Visual fidelity ledger

Compared the accepted generated concepts `../concepts/desktop-primary.png` and `../concepts/mobile-primary.png` against the final screenshots with image inspection.

| Comparison point | Result |
| --- | --- |
| Route-shield identity and quiet header | Matched. Long provincial route IDs scale inside the shield without clipping. |
| Warm paper, asphalt blue and amber provenance palette | Matched without gradients, glass effects or government-portal styling. |
| Search, segmented date views and four-field filter strip | Matched; the implementation also includes an explicit date-overlap control. |
| 56/44 desktop map/list composition | Matched. The real keyless OSM map replaces the concept's illustrated map while preserving hierarchy and marker semantics. |
| Persistent desktop detail surface | Matched after constraining the result list and keeping a scrollable provenance panel visible in the first desktop viewport. |
| Source/status/start column alignment | Matched after separating the source and start columns for high-density reviewed data. |
| Mobile map/list rhythm and bottom sheet | Matched as clean initial and selected-detail states with no horizontal overflow. |
| Safety and provenance language | Intentionally stricter: the release says “Reviewed official-source reports,” exposes uncertainty and approximate pins, and never claims a route is safe. |

The higher record density is an intentional consequence of using the reviewed official-source snapshot rather than three illustrative concept rows. No material visual or interaction mismatch remains.

## Regression checklist

- Switch among Now, This weekend, Planned and History.
- Search `MR191`; select Franschhoek Pass; inspect source, date uncertainty, coordinate disclosure, ledger and disclaimer.
- Combine area, status, source and date filters; clear filters; confirm empty state does not imply safety.
- Confirm known-expired reports leave live views and remain in History.
- Open weekend, route and area SEO surfaces and verify metadata/canonical values.
- Load the widget with area, route and limit options; copy its origin-correct iframe markup.
- Validate keyboard focus, mobile menu/filter expansion, detail-sheet dismissal and no horizontal overflow.

## Verified 2026-08-09 — category toggles and official alternatives

- Replaced the single status select with four independent, count-bearing Open/Partial/Closed/Planned toggles. Disabling Closed reduced both the live list and map from 94 to 45 items; re-enabling it restored the category.
- Added an `officialAlternative` publication field, schema/CLI validation, review-queue input and detail treatment. Exactly two reviewed MyCiTi records contain source-backed alternative stops; WCG closures correctly show “No official alternative route was supplied.”
- Atlantis roadworks search/detail displayed the Neil Hare alternative and linked to the cited MyCiTi notice. MR191 displayed the explicit absence warning and retained the no-route-safety disclaimer.
- Desktop 1536×1024: all four toggles fit the existing filter rail; the alternative panel is visible immediately below the reviewed-report stamp; list/detail/map composition remains within the accepted workspace.
- Mobile 430×932: the expanded filter surface lays out four 86px toggles on one row, reports `scrollWidth=415`, has zero unnamed buttons and preserves the map below the controls.
- Browser diagnostics contained no console entries. Automated gates passed 17/17 tests, lint, 95-record validation and production build.

Feature screenshots: `../../screenshots/status-alternatives-desktop-final.png`, `../../screenshots/official-alternative-detail-final.png`, and `../../screenshots/status-toggles-mobile-final.png`.

Fidelity comparison against the accepted desktop/mobile concepts:

| Comparison point | Result |
| --- | --- |
| Header, headline and segmented date views | Unchanged and matched. |
| Filter-rail height and control geometry | Matched; the requested four toggles intentionally replace the concept's single status select without increasing the rail height. |
| Status semantics | Matched existing green/amber/red/blue map and row colors; disabled state adds opacity and strike-through without inventing a new palette. |
| Map/list/detail composition | Unchanged at desktop 56/44 and mobile stacked layout. |
| Alternative guidance hierarchy | Added directly below the report stamp as a restrained blue/neutral information rail, using the existing border and typography system. |
| Mobile spacing and overflow | Matched; all four toggles remain readable and inside the 430px viewport. |

Above-the-fold copy diff: only the user-requested “Status categories” toggle labels replace “Status / All statuses”; no navigation, headline, safety wording or view labels changed. Intentional deviation from the original concept is limited to the requested category toggles and source-safe alternative panel. No material mismatch remains.

## Verified 2026-08-09 — local source monitoring and freshness

- A forced network check completed with three fresh content baselines, three reachable availability-only sources and zero review items. The WCG storm monitor matched the page plus ten linked official update images.
- Operations validation passed for six registered sources, six persisted monitor states, retained baseline evidence, the public health projection and an empty deduplicated comparison queue.
- Automated gates passed: 8 test files, 28 tests, lint, 95-record data validation, production build with 15 SEO entries, and `npm audit --omit=dev` with zero vulnerabilities.
- Desktop 1536×1024: the source registry displayed six monitor cards in a three-column grid with state, last/next check, cadence, source-safe message and official link.
- MR191 detail displayed `Within verification window`, separated the human `Last verified` timestamp from the network `Last checked` timestamp, disclosed the ten linked-image match, retained the explicit no-alternative warning and kept the route-safety disclaimer.
- Review route showed no live change comparison because the network evidence matched. Fixture records remained visibly demo/unpublished and their approval action remained disabled until validation.
- Mobile 430×932: source health stacked cleanly, `innerWidth=430`, `scrollWidth=415`, one page H1, no unnamed buttons and no horizontal overflow.
- Browser diagnostics contained no console entries.

Operational screenshots: `../../screenshots/operations-home-detail-final.png`, `../../screenshots/source-monitor-desktop-final.png`, and `../../screenshots/source-monitor-mobile-final.png`.

Fidelity comparison against the accepted desktop/mobile concepts:

| Comparison point | Result |
| --- | --- |
| Route-shield identity, condensed headings and quiet header | Matched on the source registry and existing road workspace. |
| Warm paper, navy structure, amber safety and green verification states | Matched; freshness adds only a restrained semantic green already present in the system. |
| Desktop content width and dense information rhythm | Matched; six operational cards use the same borders, spacing and typographic hierarchy as the review/data surfaces. |
| Mobile header and stacked card behavior | Matched at the native 430×932 viewport with no overflow. |
| Provenance and safety hierarchy | Strengthened intentionally by separating human verification from automated source checking. |
| Map/list/detail composition | Unchanged; the freshness badge and source message fit inside the existing detail rail. |

Above-the-fold home copy is unchanged except for the dynamic sentence confirming whether active reports are within verification windows. The `/sources` monitor is an intentional new operational surface derived from the accepted design system. It does not change the primary navigation or imply continuous publication. No material visual drift remains.

## Verified 2026-08-09 — Windows scheduled operation

- Installed current-user task `IsTheRoadOpen-WesternCape-SourceCheck` after explicit approval.
- Daily trigger: 06:00 Africa/Johannesburg; network required; one restart after 30 minutes; overlapping runs ignored; 30-minute execution limit.
- Ran the final wrapper through Windows Task Scheduler at 16:52. It performed the network check, operations validation and production build; returned result code `0`; returned to `Ready`; and scheduled its next run for 10 August 2026 at 06:00.
- Post-run operations validation passed with six monitor states and zero review items. `public` and `dist` health timestamps both matched `2026-08-09T14:52:57.110Z`, and the running preview served that same timestamp.
