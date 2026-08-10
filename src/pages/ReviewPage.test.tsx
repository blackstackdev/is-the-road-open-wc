import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ReviewPage } from './ReviewPage'

afterEach(cleanup)
describe('source-change review queue', () => {
  it('shows hash comparison and keeps monitored changes filesystem-gated', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [{ id: 'source-change-test', filename: 'observed.html', sourceFamily: 'Official source', sourceId: 'official', method: 'html', state: 'Needs review', receivedAt: '2026-08-09T12:00:00Z', hash: 'a'.repeat(64), previousHash: 'b'.repeat(64), snapshotFile: 'data/source-monitor/observed.html', previousSnapshotFile: 'data/source-monitor/previous.html', changeSummary: 'Normalized content changed. Human rendered-source review required.', extractedText: 'Change summary', draft: { sourceId: 'official', sourceName: 'Official source', sourceUrl: 'https://example.gov', demo: true }, ledger: [{ at: '2026-08-09T12:00:00Z', actor: 'source-monitor(local)', event: 'Changed', detail: 'No publication.' }] }] }) }))
    render(<ReviewPage />)
    expect(await screen.findByText('Change detected — no automatic publication')).toBeInTheDocument()
    expect(screen.getByText('Normalized content changed. Human rendered-source review required.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: /Filesystem review required/ })).toBeDisabled())
  })
})
