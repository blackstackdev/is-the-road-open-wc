from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


def _to_camel(value: str) -> str:
    head, *tail = value.split("_")
    return head + "".join(part.capitalize() for part in tail)


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=_to_camel, populate_by_name=True, extra="forbid")


class CandidateDraft(CamelModel):
    """Untrusted structured material drafted from one retained source change."""

    # Gemini Developer API response schemas do not accept additionalProperties.
    # Unknown model fields are ignored here; every trusted field is still checked
    # by WorkflowService before the candidate can enter the review queue.
    model_config = ConfigDict(alias_generator=_to_camel, populate_by_name=True, extra="ignore")

    road: str
    route: str = ""
    segment: str
    area: str = ""
    status: Literal["Open", "Partial", "Closed", "Planned"]
    start: str
    end: str | None = None
    cause: str = ""
    official_alternative: str = ""
    summary: str
    source_id: str
    source_name: str
    source_url: str
    source_change_hash: str
    evidence_file_sha256: str
    evidence_quotes: list[str] = Field(min_length=1, max_length=8)
    confidence: Literal["Unreviewed"] = "Unreviewed"
    lifecycle: Literal["demo"] = "demo"
    # Google GenAI's schema converter only accepts string-valued Literal fields.
    # The deterministic workflow validator enforces that this boolean is true.
    demo: bool = True


class ExtractionResult(CamelModel):
    candidate: CandidateDraft
    provider: str
    model: str


class RunStep(CamelModel):
    name: str
    status: Literal["completed", "blocked", "failed"]
    detail: str
    at: str


class AgentRun(CamelModel):
    schema_version: Literal[1] = 1
    run_id: str
    mode: Literal["mock", "gemini-adk"]
    provider: str
    model: str
    started_at: str
    completed_at: str | None = None
    queue_item_id: str | None = None
    candidate_count: int = 0
    blocked_count: int = 0
    steps: list[RunStep] = Field(default_factory=list)
    safety: dict[str, object] = Field(default_factory=dict)
    publication_guard: dict[str, object] = Field(default_factory=dict)
    candidate: dict[str, object] | None = None
    errors: list[str] = Field(default_factory=list)
