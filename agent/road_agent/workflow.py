from __future__ import annotations

import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable, Protocol
from urllib.parse import urlparse

from .mock_extractor import visible_text
from .models import AgentRun, CandidateDraft, ExtractionResult, RunStep
from .storage import atomic_write_json, read_json, resolve_inside, sha256_bytes, sha256_file


class Extractor(Protocol):
    provider: str
    model: str

    async def extract(self, evidence: dict[str, object]) -> ExtractionResult: ...


class WorkflowService:
    """Moves untrusted model output into the unpublished queue, never the public dataset."""

    def __init__(self, workspace: Path, clock: Callable[[], datetime] | None = None):
        self.workspace = workspace.resolve()
        self.clock = clock or (lambda: datetime.now(timezone.utc))
        self.queue_path = self.workspace / "data" / "review-queue.json"
        self.public_queue_path = self.workspace / "public" / "data" / "review-queue.json"
        self.public_dataset_path = self.workspace / "public" / "data" / "reviewed-notices.json"
        self.runs_path = self.workspace / "data" / "agent-runs"

    def _now(self) -> str:
        return self.clock().astimezone(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")

    def _step(self, run: AgentRun, name: str, status: str, detail: str) -> None:
        run.steps.append(RunStep(name=name, status=status, detail=detail, at=self._now()))

    def _load_queue(self) -> dict[str, object]:
        return read_json(self.queue_path, {"schemaVersion": 1, "generatedAt": None, "items": []})

    def _select_item(self, queue: dict[str, object], item_id: str | None) -> dict[str, object] | None:
        items = queue.get("items", [])
        if not isinstance(items, list):
            raise ValueError("Review queue items must be an array")
        for item in items:
            if not isinstance(item, dict):
                continue
            if item_id and item.get("id") != item_id:
                continue
            if item.get("state") == "Needs review" and item.get("sourceId") and not item.get("agentCandidate"):
                return item
        return None

    def read_evidence(self, item: dict[str, object]) -> dict[str, object]:
        snapshot_file = str(item.get("snapshotFile") or "")
        if not snapshot_file:
            raise ValueError("Queue item has no retained snapshot file")
        snapshot_path = resolve_inside(self.workspace, snapshot_file)
        content = snapshot_path.read_bytes()
        file_hash = sha256_bytes(content)
        expected_file_hash = item.get("evidenceFileSha256")
        if expected_file_hash and expected_file_hash != file_hash:
            raise ValueError("Retained evidence file SHA-256 does not match the queue item")
        draft = item.get("draft") if isinstance(item.get("draft"), dict) else {}
        text = visible_text(content.decode("utf-8", errors="replace"))[:30_000]
        return {
            "queueItemId": item.get("id"),
            "sourceId": item.get("sourceId") or draft.get("sourceId"),
            "sourceName": item.get("sourceFamily") or draft.get("sourceName"),
            "sourceUrl": draft.get("sourceUrl"),
            "sourceChangeHash": item.get("hash"),
            "previousSourceChangeHash": item.get("previousHash"),
            "snapshotFile": snapshot_file,
            "evidenceFileSha256": file_hash,
            "text": text,
        }

    def validate_candidate(self, candidate: CandidateDraft, evidence: dict[str, object]) -> list[str]:
        errors: list[str] = []
        if candidate.source_id != evidence["sourceId"]:
            errors.append("sourceId does not match the queued source change")
        if candidate.source_name != evidence["sourceName"]:
            errors.append("sourceName does not match the queued source change")
        if candidate.source_url != evidence["sourceUrl"]:
            errors.append("sourceUrl does not match the queued source change")
        parsed_url = urlparse(candidate.source_url)
        if parsed_url.scheme != "https" or not parsed_url.netloc:
            errors.append("sourceUrl must be a canonical HTTPS URL")
        if candidate.source_change_hash != evidence["sourceChangeHash"]:
            errors.append("sourceChangeHash does not match the monitor evidence")
        if candidate.evidence_file_sha256 != evidence["evidenceFileSha256"]:
            errors.append("evidenceFileSha256 does not match retained evidence bytes")
        for label, value in (("start", candidate.start), ("end", candidate.end)):
            if value:
                try:
                    datetime.fromisoformat(value.replace("Z", "+00:00"))
                except ValueError:
                    errors.append(f"{label} must be an ISO-8601 date/time")
        evidence_text = str(evidence["text"])
        for quote in candidate.evidence_quotes:
            if quote not in evidence_text:
                errors.append(f"evidence quote is not present verbatim: {quote[:80]}")
        if not any(candidate.status.lower() in quote.lower() for quote in candidate.evidence_quotes):
            errors.append("at least one evidence quote must support the proposed status")
        safety_text = " ".join([candidate.summary, candidate.cause, candidate.official_alternative])
        if re.search(r"\b(?:safe|unsafe|safest|safely)\b", safety_text, flags=re.IGNORECASE):
            errors.append("candidate language must not infer road safety")
        if candidate.confidence != "Unreviewed" or candidate.lifecycle != "demo" or candidate.demo is not True:
            errors.append("model output must remain Unreviewed demo material")
        return errors

    def _write_queue(self, queue: dict[str, object]) -> None:
        atomic_write_json(self.queue_path, queue)
        if self.public_queue_path.parent.exists():
            atomic_write_json(self.public_queue_path, queue)

    def _store_candidate(
        self,
        queue: dict[str, object],
        item: dict[str, object],
        result: ExtractionResult,
        evidence: dict[str, object],
        run: AgentRun,
    ) -> list[str]:
        errors = self.validate_candidate(result.candidate, evidence)
        ledger = item.setdefault("ledger", [])
        if not isinstance(ledger, list):
            raise ValueError("Queue item ledger must be an array")
        at = self._now()
        if errors:
            item["agentProcessing"] = {
                "status": "blocked",
                "provider": result.provider,
                "model": result.model,
                "runId": run.run_id,
                "errors": errors,
            }
            ledger.append({
                "at": at,
                "actor": "road-evidence-agent",
                "event": "Candidate blocked by deterministic validation",
                "detail": f"{len(errors)} validation error(s). Nothing was published.",
            })
            self._write_queue(queue)
            return errors

        candidate = result.candidate.model_dump(mode="json", by_alias=True)
        draft_fields = {
            key: candidate[key]
            for key in (
                "road", "route", "segment", "area", "status", "start", "end", "cause",
                "officialAlternative", "sourceId", "sourceName", "sourceUrl", "confidence", "lifecycle", "demo",
            )
        }
        item["draft"] = {**(item.get("draft") or {}), **draft_fields}
        item["extractedText"] = candidate["summary"]
        item["agentCandidate"] = {
            "schemaVersion": 1,
            "status": "untrusted-needs-human-review",
            "provider": result.provider,
            "model": result.model,
            "runId": run.run_id,
            "candidate": candidate,
            "validation": {"status": "passed-structural-gates", "errors": []},
        }
        item["state"] = "Needs review"
        ledger.append({
            "at": at,
            "actor": f"google-adk/{result.model}" if result.provider == "google-adk" else result.provider,
            "event": "Untrusted candidate drafted",
            "detail": "Structured gates passed. Human rendered-source review is still required; no public record changed.",
        })
        queue["generatedAt"] = at
        self._write_queue(queue)
        run.candidate = item["agentCandidate"]
        return []

    def _write_run(self, run: AgentRun) -> None:
        payload = run.model_dump(mode="json", by_alias=True)
        atomic_write_json(self.runs_path / f"{run.run_id}.json", payload)
        atomic_write_json(self.runs_path / "latest.json", payload)

    async def execute(self, extractor: Extractor, mode: str, item_id: str | None = None) -> AgentRun:
        started = self._now()
        run_id = "agent-" + re.sub(r"[^0-9]", "", started)[:17]
        run = AgentRun(
            run_id=run_id,
            mode=mode,
            provider=extractor.provider,
            model=extractor.model,
            started_at=started,
            safety={
                "autoPublishEnabled": False,
                "publicDatasetWriteToolAvailable": False,
                "modelOutputTrusted": False,
                "humanReviewRequired": True,
            },
        )
        public_before = sha256_file(self.public_dataset_path)
        queue = self._load_queue()
        item = self._select_item(queue, item_id)
        pending_count = sum(
            1 for queued in queue.get("items", [])
            if isinstance(queued, dict) and queued.get("state") == "Needs review" and queued.get("sourceId")
        )
        self._step(run, "monitor", "completed", f"Read the existing monitor queue; {pending_count} source change(s) need review.")
        if not item:
            self._step(run, "route", "completed", "No unprocessed monitored source change was eligible for agent extraction.")
            run.completed_at = self._now()
            run.publication_guard = {"beforeSha256": public_before, "afterSha256": public_before, "unchanged": True}
            self._write_run(run)
            return run

        run.queue_item_id = str(item["id"])
        previous_hash = item.get("previousHash")
        self._step(
            run,
            "compare",
            "completed",
            "Monitor hashes differ; retained before/after evidence remains the authority."
            if previous_hash and previous_hash != item.get("hash")
            else "First retained observation requires the same human review gate.",
        )
        try:
            evidence = self.read_evidence(item)
            self._step(run, "evidence", "completed", f"Loaded retained evidence and verified SHA-256 {evidence['evidenceFileSha256']}.")
            result = await extractor.extract(evidence)
            self._step(run, "extract", "completed", f"{result.model} produced one structured, explicitly untrusted candidate.")
            errors = self._store_candidate(queue, item, result, evidence, run)
            if errors:
                run.blocked_count = 1
                run.errors.extend(errors)
                self._step(run, "validate", "blocked", f"Deterministic gates blocked the candidate: {len(errors)} error(s).")
            else:
                run.candidate_count = 1
                self._step(run, "validate", "completed", "Structural, provenance, quote and no-safety-inference gates passed.")
                self._step(run, "enqueue", "completed", "Candidate updated the unpublished review queue and remained Needs review.")
        except Exception as error:
            run.blocked_count = 1
            run.errors.append(str(error))
            self._step(run, "extract", "failed", f"Agent processing stopped safely: {error}")

        public_after = sha256_file(self.public_dataset_path)
        unchanged = public_before == public_after
        run.publication_guard = {"beforeSha256": public_before, "afterSha256": public_after, "unchanged": unchanged}
        self._step(
            run,
            "publication-guard",
            "completed" if unchanged else "failed",
            "Reviewed public dataset SHA-256 is unchanged." if unchanged else "Public dataset changed unexpectedly; run failed closed.",
        )
        if not unchanged:
            run.errors.append("Reviewed public dataset changed during an agent run")
        run.completed_at = self._now()
        self._write_run(run)
        return run
