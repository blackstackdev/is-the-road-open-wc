from __future__ import annotations

import json
import os

from google.adk.agents import Agent
from google.adk.runners import InMemoryRunner
from google.genai import types

from .models import CandidateDraft, ExtractionResult


MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")

INSTRUCTION = """
You are the evidence-extraction specialist inside a human-governed road-notice workflow.
You receive exactly one retained official-source snapshot plus monitor provenance.

Return one CandidateDraft that:
- copies only facts explicitly supported by the supplied evidence;
- keeps confidence as Unreviewed, lifecycle as demo, and demo as true;
- preserves the supplied source identity, URL, source-change hash, and evidence SHA-256 exactly;
- includes short evidenceQuotes copied verbatim from the supplied normalized text;
- never claims or implies that a road, route, detour, or journey is safe or unsafe;
- never invents a status, date, route, segment, cause, or alternative.

Your output is untrusted candidate material. A deterministic validator and a human reviewer decide what happens next.
You have no publication capability.
""".strip()

root_agent = Agent(
    name="road_evidence_extractor",
    description="Drafts structured, unpublished road-notice candidates from retained source evidence.",
    model=MODEL,
    instruction=INSTRUCTION,
    output_schema=CandidateDraft,
    # ADK 2.6 requires the root agent to be chat-capable. The runner still sends
    # exactly one evidence message and consumes only the final structured reply.
    mode="chat",
    generate_content_config=types.GenerateContentConfig(temperature=0.1),
)


class GoogleAdkExtractor:
    provider = "google-adk"
    model = MODEL

    async def extract(self, evidence: dict[str, object]) -> ExtractionResult:
        runner = InMemoryRunner(agent=root_agent, app_name="is_the_road_open")
        session = await runner.session_service.create_session(
            app_name="is_the_road_open",
            user_id="source-monitor",
        )
        prompt = {
            "task": "Draft one untrusted CandidateDraft from this retained source change.",
            "source": {
                key: evidence[key]
                for key in (
                    "sourceId", "sourceName", "sourceUrl", "sourceChangeHash",
                    "previousSourceChangeHash", "evidenceFileSha256", "snapshotFile",
                )
            },
            "normalizedEvidenceText": evidence["text"],
        }
        message = types.Content(
            role="user",
            parts=[types.Part(text=json.dumps(prompt, ensure_ascii=False))],
        )
        final_text = ""
        async for event in runner.run_async(
            user_id="source-monitor",
            session_id=session.id,
            new_message=message,
        ):
            if event.is_final_response() and event.content and event.content.parts:
                final_text = "".join(part.text or "" for part in event.content.parts)
        if not final_text:
            raise RuntimeError("Google ADK returned no final structured candidate")
        candidate = CandidateDraft.model_validate_json(final_text)
        return ExtractionResult(candidate=candidate, provider=self.provider, model=self.model)
