# Devpost submission draft

## Project name

**Is The Road Open? — Western Cape**

## Tagline

A human-governed road-evidence agent that watches official sources, proves what changed and drafts reviewable updates without ever declaring a route safe.

## Inspiration

Road information in the Western Cape is fragmented across government pages, dated images, PDFs, transit notices and interactive maps. The difficult part is not drawing a map. It is repeatedly checking each source, retaining defensible evidence and normalizing changes without turning an automated guess into public advice.

## What it does

The Taskmaster workflow invokes the existing six-source monitor, compares approved and observed hashes, retains changed evidence, passes one bounded snapshot to a Google ADK agent using Gemini 3.5 Flash, validates the resulting `CandidateDraft` and updates the unpublished review queue. The Agent Activity screen shows every action, model/mode, evidence hashes, queue result and proof that the reviewed public dataset did not change. It exposes a deterministic credentialless proof and a separate runtime-key-gated live Gemini proof; both remain explicitly synthetic on the demo path.

Gemini output is always untrusted. The agent cannot call the reviewed-data publisher. A human must render the source, confirm every field and use the separate evidence-hash publisher before a record can appear on the map.

## How we built it

- React 19, TypeScript, Vite and Leaflet for the public map, review workspace and action UI.
- Existing Node.js source monitor for six configured source families, normalized comparisons, linked-image evidence and atomic queue writes.
- Python 3.11, FastAPI and Google ADK 2.6.3 with `gemini-3.5-flash` for structured candidate extraction.
- Pydantic schema plus deterministic path, source identity, SHA-256, ISO date, verbatim quote, status-support and safety-language gates.
- One Cloud Run-ready container serving the frontend, API and source-monitor command surface.
- Deterministic mock mode and synthetic evidence for free credentialless tests; live Gemini mode is explicit and never silently simulated.

## Challenges

The central design challenge was preserving agent usefulness without giving the model authority it should not have. We solved that by making the model a narrow untrusted transformer, keeping network evidence gathering in the existing monitor, enforcing deterministic gates outside the model and omitting any publication function from the agent runtime.

Cloud Run filesystems are ephemeral. The bounded demo keeps state inside one locked instance and clearly documents that limitation; durable multi-instance production operation would swap the storage adapter for Firestore or Cloud Storage without changing the human publication boundary.

## Accomplishments

- 95 reviewed reports remain intact and independently reproducible.
- Seven visible agent steps end in a real unpublished queue mutation.
- The public reviewed dataset is hashed before and after every run.
- Mock/no-key, validation-failure and path-traversal behavior are deterministic and tested.
- A bounded free-tier live proof used Google ADK and Gemini 3.5 Flash to create one structured candidate from synthetic evidence in about six seconds; all seven steps completed and the reviewed dataset hash stayed unchanged.
- Existing source monitoring, evidence retention and reviewed-only publishing were preserved.

## What we learned

For public-information agents, the most valuable autonomy is not removing the human from the final decision. It is removing the repetitive evidence work while making the human decision faster and better supported.

## What is next

The live Gemini Developer API proof, local Chrome QA, public Cloud Run deployment and sanitized public repository are complete. The remaining submission work is an under-four-minute public demo video and the final Devpost form. Operational multi-instance monitoring still needs a durable queue/evidence adapter; the public hackathon service deliberately remains a credentialless synthetic proof until that design and any managed Gemini secret are separately approved.

## Data sources

Western Cape Government Infrastructure notices, MyCiTi planned disruptions, i-TRAFFIC Western Cape, SANRAL and City of Cape Town source families. The source registry is discovery scope, not a claim that each source currently contributes a public road record. Every public record links to its cited source.

## Required links

- Hosted Cloud Run project: `https://is-the-road-open-wc-nybxuveukq-bq.a.run.app`
- Code repository: `https://github.com/blackstackdev/is-the-road-open-wc`
- Public demonstration video: draft script only; upload approval-gated.
- Architecture image: rendered locally at `C:\Users\deens\Documents\Codex\2026-08-10\is-the-road-open-agentic-hackathon\outputs\architecture.svg`; public upload pending.
