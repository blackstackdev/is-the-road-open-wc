import { Bot, CheckCircle2, CircleAlert, FileCheck2, Play, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

interface AgentStep { name: string; status: 'completed' | 'blocked' | 'failed'; detail: string; at: string }
interface AgentRun {
  runId: string; mode: 'mock' | 'gemini-adk'; provider: string; model: string; startedAt: string; completedAt?: string;
  candidateCount: number; blockedCount: number; steps: AgentStep[]; safety: Record<string, boolean>;
  publicationGuard: { beforeSha256?: string; afterSha256?: string; unchanged: boolean };
  candidate?: { status: string; candidate?: Record<string, unknown> }; errors: string[];
}
interface AgentHealth { mode: string; geminiCredentialConfigured: boolean; liveDemoAvailable: boolean }

const loadJson = async (url: string, init?: RequestInit) => {
  const response = await fetch(url, init)
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error(`Request failed (${response.status})`)
  return response.json() as Promise<unknown>
}

const isAgentRun = (value: unknown): value is AgentRun => Boolean(value && typeof value === 'object' && 'runId' in value && 'steps' in value && Array.isArray((value as AgentRun).steps) && (value as AgentRun).publicationGuard)
const isAgentHealth = (value: unknown): value is AgentHealth => Boolean(value && typeof value === 'object' && 'liveDemoAvailable' in value && typeof (value as AgentHealth).liveDemoAvailable === 'boolean')

const label = (value: string) => value.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())

export const AgentPage = () => {
  useDocumentMeta('Agent activity — Is The Road Open?', 'Visible, non-publishing evidence-agent runs with human review and provenance guards.')
  const [run, setRun] = useState<AgentRun | null>(null)
  const [phase, setPhase] = useState<'loading' | 'ready' | 'running' | 'error'>('loading')
  const [message, setMessage] = useState('')
  const [liveAvailable, setLiveAvailable] = useState(false)
  const [runningMode, setRunningMode] = useState<'mock' | 'live' | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const healthRequest = loadJson('/api/healthz', { signal: controller.signal }).catch(() => null)
    const latestRequest = loadJson('/api/agent/latest', { signal: controller.signal })
      .catch(() => loadJson('/data/agent-demo-run.json', { signal: controller.signal }))
    Promise.all([healthRequest, latestRequest])
      .then(([healthData, runData]) => {
        if (isAgentHealth(healthData)) setLiveAvailable(healthData.liveDemoAvailable)
        if (isAgentRun(runData)) setRun(runData)
        else setMessage('No run recorded yet. Start the guarded demo to create one.')
        setPhase('ready')
      })
      .catch(() => { setPhase('ready'); setMessage('No run recorded yet. Start the guarded demo to create one.') })
    return () => controller.abort()
  }, [])

  const runDemo = async () => {
    setPhase('running'); setRunningMode('mock'); setMessage('')
    try {
      const data = await loadJson('/api/agent/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
      if (!isAgentRun(data)) throw new Error('Agent service returned an incomplete run')
      setRun(data); setPhase('ready'); setRunningMode(null)
    } catch {
      try {
        const data = await loadJson('/data/agent-demo-run.json')
        if (!isAgentRun(data)) throw new Error('No complete demo artifact')
        setRun(data); setPhase('ready'); setRunningMode(null); setMessage('Showing the last deterministic CLI demo. Start the Python service for a fresh browser-triggered run.')
      } catch {
        setPhase('error'); setRunningMode(null); setMessage('The agent service is not running and no CLI demo artifact exists. Run npm run agent:demo or npm run agent:serve.')
      }
    }
  }

  const runLiveDemo = async () => {
    setPhase('running'); setRunningMode('live'); setMessage('Gemini is processing synthetic evidence. No live road claim or public dataset is involved.')
    try {
      const data = await loadJson('/api/agent/live-demo', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
      if (!isAgentRun(data)) throw new Error('Agent service returned an incomplete run')
      if (data.errors.length > 0 || data.candidateCount === 0 || !data.candidate?.candidate) {
        setRun(data); setPhase('error'); setRunningMode(null); setMessage('Live Gemini stopped safely. No candidate was produced or published; inspect the failed step before retrying.')
        return
      }
      setRun(data); setPhase('ready'); setRunningMode(null); setMessage('Live Gemini run completed. The candidate remains unpublished and requires human review.')
    } catch {
      setPhase('error'); setRunningMode(null); setMessage('Live Gemini stopped safely. Confirm the server is in Gemini mode with a runtime-only key, then inspect its logs before retrying.')
    }
  }

  const candidate = run?.candidate?.candidate
  return <main id="main" className="agent-page">
    <div className="agent-heading"><div className="intro"><span className="eyebrow">Taskmaster workflow · human governed</span><h1>Agent activity</h1><p>The agent watches evidence changes, drafts structured candidates and stops at the review queue. It cannot publish road claims.</p></div><div className="agent-actions"><button className="button primary" onClick={runDemo} disabled={phase === 'running'}><Play aria-hidden="true" />{runningMode === 'mock' ? 'Running guarded mock…' : 'Run deterministic demo'}</button><button className="button" onClick={runLiveDemo} disabled={phase === 'running' || !liveAvailable} title={liveAvailable ? 'Run Gemini against explicit synthetic evidence' : 'Requires Gemini runtime mode and a securely configured server key'}><Bot aria-hidden="true" />{runningMode === 'live' ? 'Gemini is extracting…' : 'Run live Gemini demo'}</button><span className={liveAvailable ? 'agent-runtime ready' : 'agent-runtime locked'}>{liveAvailable ? 'Live Gemini ready' : 'Live Gemini locked — no runtime key'}</span></div></div>
    <section className="agent-safety" aria-label="Agent safety boundary"><ShieldCheck aria-hidden="true" /><div><strong>Publication remains human-only</strong><span>Gemini output is untrusted. No “road is safe” inference. No publication tool is available to the agent.</span></div><em>Fail closed</em></section>
    {message && <p className={phase === 'error' ? 'agent-message error' : 'agent-message'} role="status">{message}</p>}
    {run && <>
      <section className="agent-metrics" aria-label="Latest run summary"><article><Bot /><span>Execution</span><strong>{run.mode === 'mock' ? 'Deterministic mock' : 'Gemini + ADK'}</strong><small>{run.model}</small></article><article><FileCheck2 /><span>Queue action</span><strong>{run.candidateCount} candidate drafted</strong><small>Still needs human review</small></article><article className={run.publicationGuard.unchanged ? 'guard-passed' : 'guard-failed'}><ShieldCheck /><span>Publication guard</span><strong>{run.publicationGuard.unchanged ? 'Dataset unchanged' : 'Guard failed'}</strong><small>SHA-256 before / after</small></article></section>
      <section className="agent-run-grid"><div className="agent-timeline"><header><div><span>Latest run</span><strong>{run.runId}</strong></div><em>{run.provider}</em></header><ol>{run.steps.map((step, index) => <li key={`${step.name}-${index}`} className={`step-${step.status}`}><span>{step.status === 'completed' ? <CheckCircle2 /> : <CircleAlert />}</span><div><small>0{index + 1} · {label(step.name)}</small><strong>{step.detail}</strong></div></li>)}</ol></div>
        <aside className="agent-candidate"><span>Unpublished candidate</span>{candidate ? <><h2>{String(candidate.road ?? 'Unnamed road')} <small>{String(candidate.route ?? '')}</small></h2><p>{String(candidate.summary ?? '')}</p><dl><div><dt>Status draft</dt><dd>{String(candidate.status ?? 'Unspecified')}</dd></div><div><dt>Segment</dt><dd>{String(candidate.segment ?? '')}</dd></div><div><dt>Confidence</dt><dd>{String(candidate.confidence ?? 'Unreviewed')}</dd></div><div><dt>Source change</dt><dd><code>{String(candidate.sourceChangeHash ?? '').slice(0, 16)}…</code></dd></div><div><dt>Evidence file</dt><dd><code>{String(candidate.evidenceFileSha256 ?? '').slice(0, 16)}…</code></dd></div></dl><div className="candidate-gate"><ShieldCheck /><strong>Needs rendered-source review</strong><span>Extraction is evidence, not publication.</span></div></> : <div className="agent-empty"><Bot /><p>No candidate was produced in this run.</p></div>}</aside>
      </section>
    </>}
  </main>
}
