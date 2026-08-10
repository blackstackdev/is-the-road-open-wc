from __future__ import annotations

from pathlib import Path

from .storage import atomic_write_json, sha256_bytes


DEMO_EVIDENCE = """<!doctype html>
<html lang="en">
  <head><title>Synthetic road notice fixture</title></head>
  <body>
    <main>
      <h1>Planned maintenance notice</h1>
      <p>Road: Hemel-en-Aarde Road</p>
      <p>Route: R321</p>
      <p>Segment: Between the R43 junction and Karwyderskraal Road</p>
      <p>Area: Overberg</p>
      <p>Status: Closed</p>
      <p>Start: 2026-08-14T06:00:00+02:00</p>
      <p>End: 2026-08-14T18:00:00+02:00</p>
      <p>Cause: Planned culvert maintenance</p>
      <p>Official alternative: Use the signed R43 and Karwyderskraal Road diversion</p>
      <p>Summary: A planned daytime closure is stated for the named R321 segment.</p>
      <p>This is synthetic hackathon evidence, not a live road notice.</p>
    </main>
  </body>
</html>
"""


def seed_demo_workspace(workspace: Path) -> str:
    evidence_relative = "data/source-monitor/snapshots/hackathon-demo/demo-road-notice.html"
    evidence_path = workspace / evidence_relative
    evidence_path.parent.mkdir(parents=True, exist_ok=True)
    evidence_bytes = DEMO_EVIDENCE.encode("utf-8")
    evidence_path.write_bytes(evidence_bytes)
    evidence_hash = sha256_bytes(evidence_bytes)
    item_id = f"source-change-hackathon-demo-{evidence_hash[:12]}"
    queue = {
        "schemaVersion": 1,
        "generatedAt": "2026-08-10T08:00:00.000Z",
        "items": [{
            "id": item_id,
            "filename": "demo-road-notice.html",
            "sourceFamily": "Synthetic official-style fixture",
            "sourceId": "hackathon-demo",
            "method": "html",
            "state": "Needs review",
            "receivedAt": "2026-08-10T08:00:00.000Z",
            "hash": evidence_hash,
            "evidenceFileSha256": evidence_hash,
            "previousHash": "b" * 64,
            "snapshotFile": evidence_relative,
            "previousSnapshotFile": "data/source-monitor/snapshots/hackathon-demo/previous.html",
            "changeSummary": "Synthetic fixture changed for a deterministic, non-publishing demonstration.",
            "extractedText": "No candidate has been drafted yet.",
            "draft": {
                "sourceId": "hackathon-demo",
                "sourceName": "Synthetic official-style fixture",
                "sourceUrl": "https://example.invalid/roads/r321-demo",
                "demo": True,
            },
            "ledger": [{
                "at": "2026-08-10T08:00:00.000Z",
                "actor": "source-monitor(demo)",
                "event": "Synthetic source change detected",
                "detail": "Fixture only. No public road record was changed.",
            }],
        }],
    }
    reviewed = {
        "schemaVersion": 1,
        "generatedAt": "2026-08-10T08:00:00.000Z",
        "notice": "Synthetic demo workspace. It does not contain live road advice.",
        "sourceSnapshots": [],
        "notices": [],
    }
    atomic_write_json(workspace / "data" / "review-queue.json", queue)
    atomic_write_json(workspace / "public" / "data" / "review-queue.json", queue)
    atomic_write_json(workspace / "public" / "data" / "reviewed-notices.json", reviewed)
    return item_id
