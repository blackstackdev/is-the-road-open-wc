from __future__ import annotations

import argparse
import asyncio
import json
import os
import shutil
import subprocess
from pathlib import Path

from .adk_extractor import GoogleAdkExtractor
from .demo import seed_demo_workspace
from .mock_extractor import DeterministicMockExtractor
from .storage import atomic_write_json, read_json
from .workflow import WorkflowService


def run_source_monitor(workspace: Path) -> None:
    npm = shutil.which("npm") or shutil.which("npm.cmd")
    if not npm:
        raise RuntimeError("npm is required to invoke the existing source monitor")
    subprocess.run([npm, "run", "sources:check"], cwd=workspace, check=True)


async def _run(args: argparse.Namespace) -> int:
    workspace = Path(args.workspace).resolve()
    if args.command == "demo":
        demo_workspace = workspace / "data" / "agent-demo"
        item_id = seed_demo_workspace(demo_workspace)
        run = await WorkflowService(demo_workspace).execute(DeterministicMockExtractor(), "mock", item_id)
        public_data = workspace / "public" / "data"
        atomic_write_json(public_data / "agent-demo-run.json", run.model_dump(mode="json", by_alias=True))
        atomic_write_json(public_data / "agent-demo-queue.json", read_json(demo_workspace / "data" / "review-queue.json"))
    else:
        if args.run_monitor:
            run_source_monitor(workspace)
        if args.mode == "gemini":
            if not os.getenv("GOOGLE_API_KEY"):
                raise RuntimeError("Live Gemini mode requires GOOGLE_API_KEY to be configured securely in the environment")
            extractor = GoogleAdkExtractor()
            mode = "gemini-adk"
        else:
            extractor = DeterministicMockExtractor()
            mode = "mock"
        run = await WorkflowService(workspace).execute(extractor, mode, args.item_id)
    print(json.dumps(run.model_dump(mode="json", by_alias=True), indent=2, ensure_ascii=False))
    return 0 if not run.errors else 2


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Run the guarded road-evidence agent workflow")
    parser.add_argument("--workspace", default=".", help="Project workspace containing data/review-queue.json")
    subparsers = parser.add_subparsers(dest="command", required=True)
    subparsers.add_parser("demo", help="Run the deterministic synthetic demo without credentials or network writes")
    run = subparsers.add_parser("run", help="Process an existing monitored source-change queue item")
    run.add_argument("--mode", choices=["mock", "gemini"], default="mock")
    run.add_argument("--item-id")
    run.add_argument("--run-monitor", action="store_true")
    return parser


def main() -> int:
    return asyncio.run(_run(build_parser().parse_args()))
