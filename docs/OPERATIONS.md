# Local source-monitor operations

The monitor detects changes in public official-source evidence. It never publishes a road-status record and never claims a route is safe.

## Policy

- Live and unknown-end reports: human re-verification every 24 hours.
- Planned reports more than seven days away: every seven days.
- Planned reports within seven days of starting: every 24 hours.
- Known-ended reports: leave live views automatically and remain in History.
- HTML change detection uses normalized visible text; the exact response is retained for review.
- PDF/image changes use binary hashes and always require rendered human review.
- Interactive/general discovery sources are availability-checked only. Reachability is not road-status evidence.

## Daily workflow

```powershell
npm run sources:check
```

The command updates:

- `data/source-monitor/state.json` — local operational state and approved/observed hashes;
- `data/source-monitor/snapshots/` — first network snapshot and changed evidence only;
- `data/review-queue.json` — unpublished comparison work;
- `public/data/source-health.json` — safe UI health summary;
- `public/data/review-queue.json` — local review-page comparison data.

The installed scheduled wrapper then runs operations validation and a production build. This copies the new safe health summary into `dist`, so the running local production preview reflects the completed check without publishing any changed road record.

An offline integrity run compares the retained reviewed baselines without contacting the sources:

```powershell
npm run sources:check:offline
```

## When a change is detected

1. Open `/review` and inspect the previous/observed hashes, evidence paths and normalized change summary.
2. Render both retained source files. Confirm road, segment, state, dates, cause and any stated alternative against the official source.
3. Update the normalized source snapshot and public notice records only where the rendered evidence supports it.
4. Run `npm run data:publish-reviewed`, `npm run data:validate`, tests and build.
5. Acknowledge the observed source hash only after that review:

```powershell
npm run sources:acknowledge -- --source wcg-storm --hash <observed-sha256> --note "Rendered source and linked images reviewed; normalized records updated"
```

Acknowledgement updates the monitoring baseline and review ledger. It does not publish road records.

## Guarded agent workflow

The agent is a research assistant for the existing review process. It can compare retained evidence, produce an untrusted candidate with Gemini through Google ADK, and add that candidate to the filesystem review queue. It has no publication tool and must never be used to claim that a road is safe.

Run the deterministic no-key demo:

```powershell
.\.venv-agent\Scripts\python.exe agent\run.py --workspace . demo
```

After Raiden has configured `GOOGLE_API_KEY` securely in the current process, an explicitly approved bounded live run is:

```powershell
$env:ROAD_AGENT_MODE = 'gemini'
.\.venv-agent\Scripts\python.exe agent\run.py --workspace . run --mode gemini --run-monitor
```

Do not paste a key into documentation, source files, logs or chat. The live command invokes the existing source monitor first, verifies retained evidence and SHA-256 provenance, writes only to `data/review-queue.json`, records visible state transitions under `data/agent-runs/`, and confirms that `public/data/reviewed-notices.json` is unchanged. Human review and the existing reviewed-data publisher remain separate operations.

For the local Cloud Run-shaped service, use `npm run agent:serve`. `GET /api/healthz` exposes non-secret runtime and guardrail status; it aliases the conventional `/healthz` route because some hosting edges intercept that path. `POST /api/agent/demo` runs the deterministic fixture. `POST /api/agent/live-demo` runs the same clearly synthetic evidence through Google ADK/Gemini only when Gemini runtime mode and a server-side key are present; its temporary workspace is deleted after the response. `POST /api/agent/run` processes the real monitored queue and remains disabled unless the same runtime gates pass. Cloud Run's filesystem is ephemeral, so a deployed production version will need an approved durable queue/evidence store before it can be treated as an operational service.

## Windows scheduling — installed 2026-08-09

The repository includes `scripts/run-source-check.ps1`. It is registered for the current Windows user as:

```text
Task: IsTheRoadOpen-WesternCape-SourceCheck
Schedule: Daily at 06:00 local time
Network: Required
Failure retry: Once after 30 minutes
Overlapping runs: Ignored
Execution limit: 30 minutes
```

Task action:

```text
Program: powershell.exe
Arguments: -NoProfile -ExecutionPolicy Bypass -File "C:\Users\deens\Documents\Codex\2026-08-09\is-the-road-open\outputs\is-the-road-open-wc\scripts\run-source-check.ps1"
```

The task was installed after Raiden's explicit approval and verified twice through Task Scheduler, including the validation/build refresh path. The final verification completed with Windows result code `0`, the public and production health timestamps matched, and the following run was scheduled for 10 August 2026 at 06:00.

Inspect or run it manually:

```powershell
Get-ScheduledTask -TaskName 'IsTheRoadOpen-WesternCape-SourceCheck'
Get-ScheduledTaskInfo -TaskName 'IsTheRoadOpen-WesternCape-SourceCheck'
Start-ScheduledTask -TaskName 'IsTheRoadOpen-WesternCape-SourceCheck'
```

Disable or remove it only when intentionally retiring local monitoring:

```powershell
Disable-ScheduledTask -TaskName 'IsTheRoadOpen-WesternCape-SourceCheck'
Unregister-ScheduledTask -TaskName 'IsTheRoadOpen-WesternCape-SourceCheck' -Confirm
```

## Failure behavior

- One failed source does not erase its previous approved hash or last successful check.
- Failed sources are retried within 24 hours and display `Check failed` in the source registry.
- Changed evidence remains `Review required` across subsequent identical checks until explicitly acknowledged.
- Duplicate queue items for the same source and observed hash are not created.

## Codex oversight

The task heartbeat `Road source watch + Nitro reminder` runs daily at 06:15, after the 06:00 Windows check. It inspects the scheduled-task result, source health, review queue, operations validation and the public-to-production health timestamp. It may repair local operational faults within scope, but it preserves the human publication gate and the no-route-safety rule. The pre-existing Nitro cancellation reminder is preserved and remains silent until 1 November 2026.
