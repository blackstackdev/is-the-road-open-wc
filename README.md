# Is The Road Open? — Western Cape

Local-first v0.2.0 of a source-linked Western Cape road-notice index and human-governed evidence agent. The working map/list product now includes a Google ADK + Gemini 3.5 Flash candidate-extraction workflow, a deterministic no-key demo, visible action logs, Cloud Run packaging and the original reviewed-only publication gate.

Public Cloud Run proof: [is-the-road-open-wc-nybxuveukq-bq.a.run.app](https://is-the-road-open-wc-nybxuveukq-bq.a.run.app/agent). The deployed service runs Google ADK with Gemini 3.5 Flash on Vertex AI using its Cloud Run service identity; deterministic mock mode remains available for credentialless tests.

## Safety and data status

This service reports what a cited source says. It never confirms that a route is safe.

- `public/data/reviewed-notices.json` contains 95 locally reviewed records: 49 Closed, 21 Partial, 20 Open reports and 5 Planned disruptions.
- The first snapshot is based on the latest Western Cape Government storm images published 30 July 2026, a long-running WCG N9 roadworks notice and MyCiTi disruptions reviewed 9 August 2026. These are source reports, not independently measured conditions.
- Generated demo fixtures are now an empty-dataset fallback only. Reviewed records suppress the fallback.
- “Open” means only that a cited notice explicitly reported a route open or reopened. It is not a safety assessment.
- Alternative routes or stops appear only when the cited official notice explicitly states one. The app does not calculate or infer diversions.
- Known end times automatically remove records from Now/Planned/Weekend after expiry. Records remain addressable in History. Unknown ends do not auto-expire and must be reverified.
- Retained third-party HTML and image evidence is intentionally excluded from the public repository. Published records keep their canonical official-source URLs and provenance metadata; maintainers reproduce local evidence only after reviewing source terms and content.

## Run locally

Requirements for the map/list product: Node.js 20+ and npm. No credentials or paid map API key are required.

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`.

The agent service additionally requires Python 3.11+. Create an isolated environment and install the pinned package:

```powershell
python -m venv .venv-agent
.\.venv-agent\Scripts\python.exe -m pip install -e ".\agent[test]"
.\.venv-agent\Scripts\python.exe agent\run.py --workspace . demo
```

The demo is deterministic, uses synthetic evidence, needs no key and never contacts Gemini. To serve the production build plus the agent API locally:

```powershell
npm run build
.\.venv-agent\Scripts\python.exe -m uvicorn road_agent.api:app --app-dir agent --host 0.0.0.0 --port 8080
```

Open `http://localhost:8080/agent`. Live Gemini mode requires `ROAD_AGENT_MODE=gemini` plus either a securely configured Developer API `GOOGLE_API_KEY` or Vertex AI application-default credentials with `GOOGLE_GENAI_USE_ENTERPRISE=true`, `GOOGLE_CLOUD_PROJECT` and `GOOGLE_CLOUD_LOCATION`; never commit or paste a key into project files. One bounded Developer API proof and one public Vertex AI proof passed on 10 August 2026 against synthetic evidence. Cloud Run does not mount the API-key secret.

Production checks:

```powershell
npm run lint
npm run test:run
npm run sources:check:offline
npm run data:publish-reviewed
npm run data:validate
npm run build
npm run preview
```

## Product surfaces

- `/` — responsive map/list with Now, This weekend and Planned views; search; area/status/source filters; and notice detail.
- `/cape-town/road-closures-this-weekend` — indexable weekend surface.
- `/planned` and `/history` — lifecycle-specific views.
- `/route/:route` and `/area/:area` — route/location index surfaces.
- `/sources` and `/methodology` — official-source registry, limits and review rules.
- `/agent` — visible seven-step agent execution, queue action and publication-hash guard, with a deterministic no-key button and a separately runtime-gated live Gemini button.
- `/api/healthz` — public runtime/guardrail status. The `/api` alias avoids hosting-edge interception of the conventional `/healthz` path.
- `/embed` — documented iframe code and local widget preview.
- `/widget` — compact, source-backlinked embeddable status list.
- `/review` — local review queue, file import, normalized fields, validation and append-only provenance display.

## Architecture

React 19 + TypeScript + Vite form the client. React Router provides public route surfaces. Leaflet + OpenStreetMap tiles provide the keyless map; if tile access is unavailable, the list and all notice details still work. Domain rules are pure TypeScript modules under `src/lib`, and the public reviewed dataset is a static local JSON file.

```text
official HTML / PDF / image
          │
          ├── general intake ──► data/ingest/inbox ──► data/review-queue.json
          │
          └── reviewed snapshot + retained SHA-256 evidence
                              │
                              ▼
                  npm run data:publish-reviewed
                              │
                              ▼
              public/data/reviewed-notices.json
                              │
                              ▼
                 map, list, SEO pages, widget
```

The CLI ingester fingerprints source files with SHA-256 and writes atomically. HTML/text receives bounded route/status suggestions. PDFs and images are retained as evidence but are not silently trusted; the queue records that local PDF text/OCR and visual review are required. The first reviewed snapshot is reproducible from `data/source-snapshots`; its publisher verifies every retained evidence hash before atomically replacing the public dataset.

The source monitor is a separate non-publishing layer. It normalizes official HTML, fingerprints up to ten linked WCG notice images, retains changed evidence, and creates a comparison item in the review queue. The new Python service reads only those queued changes, loads retained evidence inside the configured workspace, uses Google ADK with `gemini-3.5-flash` to draft a structured candidate, applies deterministic provenance/safety gates and writes only to the same unpublished queue. Availability-only checks never become road-status evidence. See `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md`.

```text
official source registry ──► source monitor ──► source health UI
                                  │
                                  └── changed evidence ──► review queue
                                                               │
                                       human-rendered review ──┘
                                                               │
                                                   reviewed publisher
```

The agent is deliberately denied a publication tool. Its output always remains `Unreviewed`, `demo: true` candidate material until the existing human-rendered review and evidence-hash publisher are used. `npm run agent:demo` produces a synthetic proof artifact without touching `public/data/reviewed-notices.json`.

## Updating data safely

Run the source check first:

```powershell
npm run sources:check
```

This contacts six configured official source pages, updates the local health summary, and queues changed evidence without publishing it. Use `npm run sources:check:offline` to verify retained baselines without network access.

1. Save a specific official notice—not a private document or credential-bearing file—under `data/ingest/inbox`.
2. Run `npm run ingest`. This only appends unpublished queue items and never writes the public dataset.
3. Open `/review` for the field model and validation behavior. Render the original PDF/image/HTML outside the browser queue and compare every field.
4. Confirm road/route, affected segment or area, status, start/end or explicit unknown, cause/event, any explicitly stated official alternative/diversion, official source name, canonical notice URL, publication time, last-verified time, confidence, lifecycle and coordinates. Never infer an alternative route.
5. Append the reviewer decision to the provenance ledger.
6. For a maintained source snapshot, update its normalized manifest and retained evidence, then run `npm run data:publish-reviewed`.
7. Run `npm run data:validate`, tests and build. Never bypass a failed evidence hash or validation gate.

The browser review surface stores demonstration drafts in `localStorage`; it does not claim to write the filesystem. The CLI is the filesystem boundary.

## Official source families

- [Western Cape Government Infrastructure road-closure updates](https://www.westerncape.gov.za/infrastructure/article/western-cape-road-closures-due-storm) — dated updates can be dominated by district images; image-derived facts require rendered-source review.
- [i-TRAFFIC](https://www.i-traffic.co.za/map) — operational map whose coverage is limited to Freeway Management System areas; it is not treated as a complete provincial register.
- [MyCiTi planned disruptions](https://www.myciti.org.za/en/timetables/planned-service-disruptions/) — transit disruptions are kept distinct from general road-closure claims.
- [SANRAL](https://www.nra.co.za/) — national road source family; attach the specific canonical notice during review.
- [City of Cape Town](https://www.capetown.gov.za/) — individual notices and PDFs require a specific cited URL.

The source registry describes where evidence may come from. It is not proof that every source currently has an ingested notice. i-TRAFFIC reported no emergency alerts during the 9 August review and is not scraped; no current SANRAL or City of Cape Town road record met the publication gate in this snapshot.

## SEO and deployment options

`index.html` includes baseline title, description, Open Graph and theme metadata; page routes update titles, descriptions and canonical URLs; `robots.txt` blocks `/review`. The post-build SEO generator creates route-specific HTML entry shells and a sitemap for weekend, lifecycle, route and area pages. It defaults to the local preview origin. For a future authorized deployment, build with the approved public origin:

```powershell
$env:SITE_URL='https://approved.example'
npm run build
```

The Vite output can be hosted on any static host that supports SPA fallback to `index.html` (for example Netlify, Cloudflare Pages, Vercel static output or an Nginx server). For stronger crawler guarantees at national scale, add build-time prerendering or migrate public pages to an SSR/static-generation framework. The combined frontend/API image is publicly deployed to Cloud Run for the hackathon proof.

## Testing

Vitest covers:

- known-end expiry and history retention;
- unknown-end handling;
- weekend overlap calculation;
- bounded route/status normalization and ambiguous text;
- provenance-critical validation;
- combined query/area/status/source/date filtering;
- the 95-record reviewed snapshot counts, source URLs, coordinate disclosures and provenance ledgers;
- the core interaction path: load → switch view → search → select → inspect disclaimer.
- source normalization and stable fingerprints, linked-image composite hashes, cadence calculation, change summaries, non-publishing review items and freshness states.
- Google ADK model/schema wiring, exact evidence-file hashing, workspace path containment, verbatim quote support, no-safety-inference blocking, queue-only writes, API demo execution and an unchanged public-dataset hash.

Browser QA should cover desktop 1536×1024 and mobile 430×932, then the weekend, widget and review routes. See `docs/QA.md`.

## Design system and concepts

The visual system was derived from four generated production concepts before implementation. They are stored one directory above this project in `../concepts`: `desktop-primary.png`, `mobile-primary.png`, `weekend-seo-detail.png`, and `review-queue.png`. See `docs/DESIGN_SYSTEM.md` for the extracted tokens and fidelity rules.

## Known limitations

- The reviewed dataset is a dated local snapshot. The monitor detects evidence changes and exposes staleness, but it does not infer new road facts or publish without human review.
- Monitoring runs manually with `npm run sources:check` and automatically through the installed current-user Windows task `IsTheRoadOpen-WesternCape-SourceCheck` at 06:00 local time. The task requires network access, retries once after 30 minutes and prevents overlapping runs.
- Normalized HTML hashing can produce a review item after harmless publisher markup changes; rendered comparison is the safety gate.
- Leaflet map tiles require ordinary internet access to OpenStreetMap; the application needs no API key and the list remains usable without tiles.
- HTML extraction is intentionally bounded. PDF/image extraction is queue-only until a trusted local parser/OCR and human review are completed.
- Build output includes route-specific metadata shells, but public page bodies still hydrate as a React SPA rather than server-rendered content.
- Browser-approved review drafts remain local to that browser until a maintainer transfers a validated record through the filesystem workflow.

## Commercial and publishing boundary

No ads, affiliates, sponsorships, premium alerts, domain purchase or automated publication is connected. The approved public GitHub repository and Google Cloud Run hackathon deployment are live under a US$5 monthly budget alert.
