from __future__ import annotations

from fastapi.testclient import TestClient
from google.adk.runners import InMemoryRunner
from google.genai import _transformers

from road_agent.adk_extractor import MODEL, root_agent
from road_agent import api
from road_agent.api import app
from road_agent.mock_extractor import DeterministicMockExtractor
from road_agent.models import CandidateDraft


def _schema_keys(value: object) -> set[str]:
    if isinstance(value, dict):
        return set(value) | {key for child in value.values() for key in _schema_keys(child)}
    if isinstance(value, list):
        return {key for child in value for key in _schema_keys(child)}
    return set()


def test_google_adk_agent_is_wired_to_required_model_and_schema() -> None:
    assert MODEL == "gemini-3.5-flash"
    assert root_agent.model == "gemini-3.5-flash"
    assert root_agent.output_schema is CandidateDraft
    assert root_agent.mode == "chat"
    InMemoryRunner(agent=root_agent, app_name="adk-construction-test")
    schema = CandidateDraft.model_json_schema(by_alias=True)
    _transformers.process_schema(schema, None)
    assert "additionalProperties" not in _schema_keys(schema)
    assert "additional_properties" not in _schema_keys(schema)


def test_health_discloses_guardrails_without_credentials() -> None:
    response = TestClient(app).get("/healthz")
    assert response.status_code == 200
    body = response.json()
    assert body["framework"] == "Google ADK"
    assert body["model"] == "gemini-3.5-flash"
    assert body["autoPublishEnabled"] is False
    assert body["humanReviewRequired"] is True
    assert body["liveDemoAvailable"] is False

    public_response = TestClient(app).get("/api/healthz")
    assert public_response.status_code == 200
    assert public_response.json() == body


def test_health_accepts_vertex_runtime_without_an_api_key(monkeypatch) -> None:
    monkeypatch.setattr(api, "mode", "gemini")
    monkeypatch.delenv("GOOGLE_API_KEY", raising=False)
    monkeypatch.setenv("GOOGLE_GENAI_USE_ENTERPRISE", "true")
    monkeypatch.setenv("GOOGLE_CLOUD_PROJECT", "test-project")
    monkeypatch.setenv("GOOGLE_CLOUD_LOCATION", "global")
    body = TestClient(app).get("/api/healthz").json()
    assert body["geminiCredentialConfigured"] is True
    assert body["liveDemoAvailable"] is True


def test_demo_endpoint_shows_multi_step_action_and_unchanged_publication_guard() -> None:
    response = TestClient(app).post("/api/agent/demo")
    assert response.status_code == 200
    body = response.json()
    assert body["mode"] == "mock"
    assert body["candidateCount"] == 1
    assert body["publicationGuard"]["unchanged"] is True
    assert [step["name"] for step in body["steps"]] == [
        "monitor", "compare", "evidence", "extract", "validate", "enqueue", "publication-guard"
    ]


def test_live_demo_is_runtime_gated_and_never_echoes_the_key(monkeypatch) -> None:
    blocked = TestClient(app).post("/api/agent/live-demo")
    assert blocked.status_code == 409

    monkeypatch.setattr(api, "mode", "gemini")
    monkeypatch.setenv("GOOGLE_API_KEY", "test-runtime-secret-that-must-not-echo")
    monkeypatch.setattr(api, "GoogleAdkExtractor", DeterministicMockExtractor)
    response = TestClient(app).post("/api/agent/live-demo")
    assert response.status_code == 200
    body = response.json()
    assert body["mode"] == "gemini-adk"
    assert body["candidateCount"] == 1
    assert body["publicationGuard"]["unchanged"] is True
    assert "test-runtime-secret-that-must-not-echo" not in response.text
