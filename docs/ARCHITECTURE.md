# Agent architecture

The hackathon build is an event-driven Taskmaster workflow inside the existing product. It is not a second road application and it is not a chatbot.

```mermaid
flowchart LR
  Trigger["Manual trigger or future Cloud Scheduler"] --> CloudRun["Cloud Run service\nFastAPI + React"]
  CloudRun --> Monitor["Existing six-source monitor\nNode.js"]
  Monitor --> Sources["Configured public sources"]
  Sources --> Evidence["Retained snapshots +\nSHA-256 provenance"]
  Evidence --> Compare["Change comparison"]
  Compare --> Queue["Filesystem review queue\nunpublished"]
  Queue --> ADK["Google ADK extractor\nGemini 3.5 Flash"]
  ADK --> Gates["Deterministic gates\npath, hash, quote, schema, safety"]
  Gates --> Queue
  Queue --> Activity["Agent activity + review UI"]
  Activity --> Human["Human rendered-source review"]
  Human --> Publisher["Existing reviewed-data publisher"]
  Publisher --> Public["Reviewed public dataset\nmap, list, widget"]

  Guard["No publication tool\nGemini output is untrusted"] -. constrains .-> ADK
  Guard -. constrains .-> Gates
```

The editable diagram source is [architecture.mmd](architecture.mmd).

## Trust boundaries

1. The existing source monitor owns network retrieval, normalized change detection and evidence retention. The agent does not replace or weaken it.
2. The ADK agent receives one bounded normalized evidence snapshot plus fixed source metadata and hashes. It can only return a `CandidateDraft`.
3. Deterministic code checks workspace containment, HTTPS source identity, monitor/evidence hashes, ISO dates, verbatim evidence quotes, status support and prohibited safety language.
4. A passing candidate is written to `data/review-queue.json` as `untrusted-needs-human-review`. Its state remains `Needs review`.
5. The agent process has no function that writes `public/data/reviewed-notices.json`. Every run hashes that file before and after processing and fails closed if it changes.
6. Only the separate existing human-reviewed publisher can change the public dataset.

## State and failure behavior

- Local operation retains queue and run logs on the project filesystem with atomic JSON replacement.
- A Cloud Run container uses the same adapter on its ephemeral filesystem. That is sufficient for a bounded demonstration but is not claimed as durable multi-instance production storage.
- `containerConcurrency: 1` and an application lock prevent overlapping agent writes in the submitted Cloud Run template.
- A production expansion would replace only the storage adapter with Firestore or Cloud Storage; the agent, validators and human publication gate do not change.
- Source, extraction or validation failures create no public record. Live Gemini mode is disabled unless `ROAD_AGENT_MODE=gemini` and a runtime-only `GOOGLE_API_KEY` are present.

## Runtime surfaces

- `GET /healthz`: model/framework/mode and safety state, never the credential.
- `POST /api/agent/demo`: deterministic synthetic seven-step proof with no network or key.
- `POST /api/agent/live-demo`: live Google ADK/Gemini extraction against explicit synthetic evidence; available only in Gemini runtime mode with a server-side key. The temporary workspace is deleted after the response.
- `POST /api/agent/run`: live monitored-source processing; disabled in mock mode and fails closed without credentials.
- `GET /api/agent/latest`: latest visible run evidence.
- `GET /api/review-queue`: unpublished queue for the review UI.
- `/agent`: human-readable proof of action and publication guard.
