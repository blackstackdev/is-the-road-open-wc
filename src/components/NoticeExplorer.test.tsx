import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { NoticeExplorer } from './NoticeExplorer'

vi.mock('./MapPanel', () => ({ MapPanel: () => <div aria-label="Interactive fixture notice map" /> }))
beforeEach(() => { vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ notices: [] }) })) })
afterEach(cleanup)
describe('core notice interaction', () => {
  it('loads fixtures, switches to weekend, filters, and opens source-safe detail', async () => { const user = userEvent.setup(); render(<MemoryRouter><NoticeExplorer /></MemoryRouter>); await waitFor(() => expect(screen.getByRole('tab', { name: 'Now' })).toBeInTheDocument()); await user.click(screen.getByRole('tab', { name: 'This weekend' })); const search = screen.getByPlaceholderText('Search a road, route or area'); await user.type(search, 'R44'); const rowTitle = await screen.findByText('Clarence Drive', { selector: 'strong' }); expect(rowTitle).toBeInTheDocument(); await user.click(rowTitle); expect(screen.getByRole('heading', { name: 'Clarence Drive' })).toBeInTheDocument(); expect(screen.getByText(/no official alternative route was supplied/i)).toBeInTheDocument(); expect(screen.getByText(/does not confirm that a route is safe/i)).toBeInTheDocument() })

  it('toggles each status category independently', async () => { const user = userEvent.setup(); render(<MemoryRouter><NoticeExplorer /></MemoryRouter>); await waitFor(() => expect(screen.getByRole('tab', { name: 'Now' })).toBeInTheDocument()); await user.click(screen.getByRole('tab', { name: 'This weekend' })); const partial = screen.getByRole('button', { name: /Partial status/ }); expect(partial).toHaveAttribute('aria-pressed', 'true'); expect(screen.getByText('Clarence Drive', { selector: 'strong' })).toBeInTheDocument(); await user.click(partial); expect(partial).toHaveAttribute('aria-pressed', 'false'); expect(screen.queryByText('Clarence Drive', { selector: 'strong' })).not.toBeInTheDocument(); await user.click(partial); expect(screen.getByText('Clarence Drive', { selector: 'strong' })).toBeInTheDocument() })
})
