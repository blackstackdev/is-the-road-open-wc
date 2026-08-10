# All Things Agentic implementation plan

Category: **The Taskmaster**
Build target: **Gemini 3.5 Flash + Google ADK + Cloud Run**
Contest deadline: **31 August 2026, 5:00 PM Pacific Time** (1 September 2026, 02:00 SAST)
Budget target: **R0**

Primary references: [official rules](https://allthingsagentichackathon.devpost.com/rules), [official resources](https://allthingsagentichackathon.devpost.com/resources), [Gemini 3.5 Flash](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash), [Google ADK](https://google.github.io/adk-docs), and the [Cloud Run container contract](https://cloud.google.com/run/docs/container-contract).

## What we are solving

Western Cape road notices are scattered across government pages, images, PDFs, transit notices and interactive maps. The recurring chore is not answering a chat question; it is watching sources, noticing meaningful changes, preserving proof, turning messy evidence into consistent candidate records and routing those candidates to a person without ever silently publishing a model claim.

The product already supplied the map, six-source monitor, retained evidence, SHA-256 provenance, review queue and reviewed-only publisher. The hackathon work adds the autonomous coordination layer and visible proof of action.

## Judging alignment

| Official weight | Evidence in this build |
| --- | --- |
| Innovation & Operational Utility — 40% | A real background chore is reduced from six-source checking and manual transcription to change-triggered, evidence-bound candidate drafting. The agent changes queue state and logs rather than merely replying. |
| Architectural Discipline & Tech Stack — 30% | Google ADK with `gemini-3.5-flash`; isolated monitor/extractor/validator/storage responsibilities; atomic queue writes; exact evidence hashes; workspace path containment; one-item routing; lock/concurrency bounds; no publication capability. |
| Demo & Production Readiness — 30% | `/agent` shows seven steps, candidate state and before/after public-dataset hashes through separate deterministic and runtime-gated live Gemini controls. Tests, Dockerfile, Cloud Run template, architecture diagram, spin-up instructions and a four-minute script are included. |

## Milestones to the deadline

1. **10–12 August — local guarded workflow:** ADK agent definition, mock mode, validators, queue adapter, API, activity UI and deterministic tests.
2. **Completed 10 August — live model proof:** one bounded synthetic retained fixture passed through Google ADK and Gemini 3.5 Flash on the free Developer API tier. It produced one unpublished candidate in about six seconds, passed deterministic gates and left the reviewed dataset hash unchanged. The runtime key was cleared and not stored. A real queued-source run remains optional and must use an actual detected change rather than manufacture one.
3. **Completed 10 August — approved Cloud Run proof:** linked Raiden's free-trial billing after explicit approval and deployed the public mock-mode proof in `africa-south1` at min scale zero with a two-instance ceiling. A dedicated `roles/run.builder` account built revision `is-the-road-open-wc-00001-w2k`; no Gemini key is stored in Cloud Run.
4. **10–27 August — submission package:** architecture render, Chrome desktop interaction proof and sanitized public repository are complete. Remaining work is an unedited under-four-minute demo and the final English Devpost form.
5. **28–30 August — buffer:** clean public repository, rights/data-source review, fresh install rehearsal and submission checklist. Do not rely on deadline day.

## Explicit non-goals

- No route-safety judgement, navigation or inferred diversion.
- No automatic publication and no model access to the reviewed publisher.
- No replacement of the existing monitor, evidence retention or validation.
- No extra Google services, multi-agent theater or persistent memory unless a proven need justifies them.
- No deployment, account connection, billing, credit request, public repository or Devpost submission in the local implementation phase.

## Approval-gated blockers

- The first live Gemini proof is complete. Future live runs still require a runtime-only `GOOGLE_API_KEY`; no key is stored in the project.
- Public Cloud Run proof is complete. A live-cloud Gemini demo still requires Raiden to configure the existing key through an approved managed secret flow; Codex must never receive or store it.
- The sanitized public repository is live at `https://github.com/blackstackdev/is-the-road-open-wc`. Public video upload and final Devpost submission remain pending.
- Before making evidence public, review the source terms and the repository contents for third-party data/media rights.
