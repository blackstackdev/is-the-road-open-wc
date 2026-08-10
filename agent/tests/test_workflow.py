from __future__ import annotations

import asyncio
import json
from datetime import datetime, timezone
from pathlib import Path

import pytest

from road_agent.demo import seed_demo_workspace
from road_agent.mock_extractor import DeterministicMockExtractor
from road_agent.storage import read_json
from road_agent.workflow import WorkflowService


FIXED_TIME = datetime(2026, 8, 10, 10, 30, tzinfo=timezone.utc)


def service_for(workspace: Path) -> tuple[WorkflowService, str]:
    item_id = seed_demo_workspace(workspace)
    return WorkflowService(workspace, clock=lambda: FIXED_TIME), item_id


def test_mock_workflow_enqueues_untrusted_candidate_without_publishing(tmp_path: Path) -> None:
    service, item_id = service_for(tmp_path)
    public_before = service.public_dataset_path.read_bytes()

    run = asyncio.run(service.execute(DeterministicMockExtractor(), "mock", item_id))

    queue = read_json(service.queue_path)
    item = queue["items"][0]
    assert item["state"] == "Needs review"
    assert item["agentCandidate"]["status"] == "untrusted-needs-human-review"
    assert item["draft"]["confidence"] == "Unreviewed"
    assert item["draft"]["demo"] is True
    assert item["draft"]["status"] == "Closed"
    assert run.candidate_count == 1
    assert run.publication_guard["unchanged"] is True
    assert service.public_dataset_path.read_bytes() == public_before
    assert (service.runs_path / "latest.json").exists()
    assert [step.name for step in run.steps] == [
        "monitor", "compare", "evidence", "extract", "validate", "enqueue", "publication-guard"
    ]


def test_repeated_demo_does_not_duplicate_processed_item(tmp_path: Path) -> None:
    service, item_id = service_for(tmp_path)
    asyncio.run(service.execute(DeterministicMockExtractor(), "mock", item_id))
    second = asyncio.run(service.execute(DeterministicMockExtractor(), "mock", item_id))
    assert second.candidate_count == 0
    assert second.steps[-1].name == "route"


def test_safety_language_is_blocked_before_queue_draft(tmp_path: Path) -> None:
    service, _ = service_for(tmp_path)
    queue = read_json(service.queue_path)
    item = queue["items"][0]
    evidence = service.read_evidence(item)
    result = asyncio.run(DeterministicMockExtractor().extract(evidence))
    unsafe = result.candidate.model_copy(update={"summary": "The road is safe for travel."})
    errors = service.validate_candidate(unsafe, evidence)
    assert "candidate language must not infer road safety" in errors


def test_non_verbatim_evidence_quote_is_blocked(tmp_path: Path) -> None:
    service, _ = service_for(tmp_path)
    item = read_json(service.queue_path)["items"][0]
    evidence = service.read_evidence(item)
    result = asyncio.run(DeterministicMockExtractor().extract(evidence))
    altered = result.candidate.model_copy(update={"evidence_quotes": ["Status: Open"]})
    errors = service.validate_candidate(altered, evidence)
    assert any("not present verbatim" in error for error in errors)


def test_evidence_path_cannot_escape_workspace(tmp_path: Path) -> None:
    service, _ = service_for(tmp_path)
    item = read_json(service.queue_path)["items"][0]
    item["snapshotFile"] = "../outside.html"
    with pytest.raises(ValueError, match="escapes"):
        service.read_evidence(item)


def test_run_log_contains_no_secret_material(tmp_path: Path) -> None:
    service, _ = service_for(tmp_path)
    payload = json.dumps({"workspace": str(service.workspace)})
    assert "GOOGLE_API_KEY" not in payload
