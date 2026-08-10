import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AgentPage } from './AgentPage'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('agent activity proof', () => {
  it('shows guarded multi-step execution and an unchanged public dataset', async () => {
    const run = {
      runId: 'agent-test', mode: 'mock', provider: 'deterministic-mock', model: 'road-fixture-parser-v1', startedAt: '2026-08-10T08:00:00Z', completedAt: '2026-08-10T08:00:01Z', candidateCount: 1, blockedCount: 0,
      steps: [{ name: 'monitor', status: 'completed', detail: 'Read the existing monitor queue.', at: '2026-08-10T08:00:00Z' }, { name: 'publication-guard', status: 'completed', detail: 'Reviewed public dataset SHA-256 is unchanged.', at: '2026-08-10T08:00:01Z' }],
      safety: { autoPublishEnabled: false, humanReviewRequired: true }, publicationGuard: { beforeSha256: 'a'.repeat(64), afterSha256: 'a'.repeat(64), unchanged: true },
      candidate: { status: 'untrusted-needs-human-review', candidate: { road: 'Demo road', route: 'R1', segment: 'Demo segment', status: 'Closed', confidence: 'Unreviewed', summary: 'A synthetic closure is stated.', sourceChangeHash: 'b'.repeat(64), evidenceFileSha256: 'c'.repeat(64) } }, errors: [],
    }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => run }))
    render(<AgentPage />)
    expect(await screen.findByText('Dataset unchanged')).toBeInTheDocument()
    expect(screen.getByText('Publication remains human-only')).toBeInTheDocument()
    expect(screen.getByText('Needs rendered-source review')).toBeInTheDocument()
    expect(screen.getByText('Reviewed public dataset SHA-256 is unchanged.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Run live Gemini demo' })).toBeDisabled()
  })

  it('runs the live synthetic endpoint only when the runtime reports Gemini ready', async () => {
    const liveRun = {
      runId: 'agent-live-test', mode: 'gemini-adk', provider: 'google-adk', model: 'gemini-3.5-flash', startedAt: '2026-08-10T09:50:16Z', completedAt: '2026-08-10T09:50:22Z', candidateCount: 1, blockedCount: 0,
      steps: [{ name: 'extract', status: 'completed', detail: 'gemini-3.5-flash produced one structured, explicitly untrusted candidate.', at: '2026-08-10T09:50:22Z' }, { name: 'publication-guard', status: 'completed', detail: 'Reviewed public dataset SHA-256 is unchanged.', at: '2026-08-10T09:50:22Z' }],
      safety: { autoPublishEnabled: false, humanReviewRequired: true }, publicationGuard: { beforeSha256: 'a'.repeat(64), afterSha256: 'a'.repeat(64), unchanged: true },
      candidate: { status: 'untrusted-needs-human-review', candidate: { road: 'Demo road', route: 'R1', segment: 'Demo segment', status: 'Closed', confidence: 'Unreviewed', summary: 'A synthetic closure is stated.', sourceChangeHash: 'b'.repeat(64), evidenceFileSha256: 'c'.repeat(64) } }, errors: [],
    }
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      const data = url === '/api/healthz' ? { mode: 'gemini', geminiCredentialConfigured: true, liveDemoAvailable: true } : liveRun
      return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => data }
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<AgentPage />)
    const liveButton = await screen.findByRole('button', { name: 'Run live Gemini demo' })
    expect(liveButton).toBeEnabled()
    expect(screen.getByText('Live Gemini ready')).toBeInTheDocument()
    fireEvent.click(liveButton)
    await screen.findByText('Live Gemini run completed. The candidate remains unpublished and requires human review.')
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/agent/live-demo', expect.objectContaining({ method: 'POST' })))
  })

  it('reports a model failure as safely stopped when no candidate was produced', async () => {
    const failedRun = {
      runId: 'agent-live-failed', mode: 'gemini-adk', provider: 'google-adk', model: 'gemini-3.5-flash', startedAt: '2026-08-10T11:56:01Z', completedAt: '2026-08-10T11:56:02Z', candidateCount: 0, blockedCount: 1,
      steps: [{ name: 'extract', status: 'failed', detail: 'Gemini request was rejected.', at: '2026-08-10T11:56:02Z' }, { name: 'publication-guard', status: 'completed', detail: 'Reviewed public dataset SHA-256 is unchanged.', at: '2026-08-10T11:56:02Z' }],
      safety: { autoPublishEnabled: false, humanReviewRequired: true }, publicationGuard: { beforeSha256: 'a'.repeat(64), afterSha256: 'a'.repeat(64), unchanged: true },
      errors: ['Gemini request was rejected.'],
    }
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const data = String(input) === '/api/healthz' ? { mode: 'gemini', geminiCredentialConfigured: true, liveDemoAvailable: true } : failedRun
      return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => data }
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<AgentPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Run live Gemini demo' }))
    expect(await screen.findByText('Live Gemini stopped safely. No candidate was produced or published; inspect the failed step before retrying.')).toBeInTheDocument()
    expect(screen.getByText('No candidate was produced in this run.')).toBeInTheDocument()
    expect(screen.getByText('Dataset unchanged')).toBeInTheDocument()
  })
})
