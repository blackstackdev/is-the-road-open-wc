from __future__ import annotations

import html
import re

from .models import CandidateDraft, ExtractionResult


def visible_text(value: str) -> str:
    value = re.sub(r"<(script|style)\b[^>]*>[\s\S]*?</\1>", " ", value, flags=re.IGNORECASE)
    value = re.sub(r"<[^>]+>", "\n", value)
    lines = [re.sub(r"\s+", " ", html.unescape(line)).strip() for line in value.splitlines()]
    return "\n".join(line for line in lines if line)


class DeterministicMockExtractor:
    provider = "deterministic-mock"
    model = "road-fixture-parser-v1"

    async def extract(self, evidence: dict[str, object]) -> ExtractionResult:
        text = str(evidence["text"])

        def field(label: str, required: bool = True) -> str:
            match = re.search(rf"(?mi)^{re.escape(label)}:\s*(.+)$", text)
            if match:
                return match.group(1).strip()
            if required:
                raise ValueError(f"Mock fixture is missing '{label}:'")
            return ""

        status = field("Status")
        end = field("End", required=False) or None
        source_change_hash = str(evidence["sourceChangeHash"])
        evidence_file_sha256 = str(evidence["evidenceFileSha256"])
        candidate = CandidateDraft(
            road=field("Road"),
            route=field("Route", required=False),
            segment=field("Segment"),
            area=field("Area", required=False),
            status=status,
            start=field("Start"),
            end=end,
            cause=field("Cause", required=False),
            official_alternative=field("Official alternative", required=False),
            summary=field("Summary"),
            source_id=str(evidence["sourceId"]),
            source_name=str(evidence["sourceName"]),
            source_url=str(evidence["sourceUrl"]),
            source_change_hash=source_change_hash,
            evidence_file_sha256=evidence_file_sha256,
            evidence_quotes=[
                f"Road: {field('Road')}",
                f"Segment: {field('Segment')}",
                f"Status: {status}",
                f"Start: {field('Start')}",
            ],
        )
        return ExtractionResult(candidate=candidate, provider=self.provider, model=self.model)
