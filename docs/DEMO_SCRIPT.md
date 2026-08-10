# Four-minute demo script

Target length: 3:30–3:50. The final recording must show the deployed Cloud Run URL or console/log proof. Do not splice the core run.

## 0:00–0:35 — the friction

Show the 95-report map and source registry.

> Western Cape road notices are scattered across pages, images, PDFs and interactive maps. “Is The Road Open?” reports only reviewed, cited notices. It never tells you a road is safe. The repetitive work is monitoring every source, preserving proof and turning changes into reviewable records.

## 0:35–1:00 — the boundary

Open `/agent` and point to “Publication remains human-only.”

> Gemini is not the authority. It receives retained evidence and drafts an untrusted candidate. It has no publication tool. Deterministic gates and a human reviewer remain between the model and the public map.

## 1:00–2:15 — unedited proof of action

Show that the deterministic control is always available while **Run live Gemini demo** is enabled only by a configured Gemini runtime. The deployed proof uses Vertex AI service identity, so no API key appears in the browser. Click **Run live Gemini demo** and keep the complete run visible:

1. monitor queue read;
2. change comparison;
3. retained evidence SHA-256 verification;
4. structured extraction;
5. deterministic validation;
6. unpublished queue update;
7. public-dataset hash guard.

For the final competition recording, run the approved synthetic fixture once and show Google ADK/Gemini in the run metadata.

## 2:15–2:55 — inspect the result

Show the candidate, `Unreviewed` confidence, evidence hashes and `/review` queue.

> The agent did real work: it routed a source change, gathered evidence, transformed messy text into a schema and changed queue state. But it stopped exactly where public trust requires it to stop.

## 2:55–3:30 — architecture and Cloud Run

Show the architecture diagram, then the approved Cloud Run `.run` URL, service page or logs.

> The existing Node monitor and React product are packaged with a Python FastAPI/Google ADK service on Cloud Run. Components are isolated, failures close safely, and min scale zero keeps the intended spend at R0 during development.

## 3:30–3:50 — close

> This is a Taskmaster for public-information maintenance: autonomous where repetition is costly, human-governed where a wrong claim matters.

## Recording gate

- English audio or subtitles.
- Under four minutes.
- Cloud Run proof visible.
- No API key, account email, billing identifier or private console detail visible.
- No statement that a road is safe.
- No claim that mock mode called Gemini.
- Public video upload requires separate approval.
