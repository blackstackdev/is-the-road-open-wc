import { List, Map, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { officialSources } from '../data/sources'
import { useNotices } from '../hooks/useNotices'
import { filterNotices } from '../lib/filter'
import type { NoticeFilters, RoadNotice, RoadStatus, ViewMode } from '../types'
import { DetailPanel } from './DetailPanel'
import { MapPanel } from './MapPanel'
import { NoticeList } from './NoticeList'
import { PreviewBanner } from './PreviewBanner'

const views: { id: ViewMode; label: string }[] = [{ id: 'now', label: 'Now' }, { id: 'weekend', label: 'This weekend' }, { id: 'planned', label: 'Planned' }]
const statusCategories: RoadStatus[] = ['Open', 'Partial', 'Closed', 'Planned']
const defaults: NoticeFilters = { query: '', area: 'all', status: [...statusCategories], source: 'all', date: '', view: 'now' }

export const NoticeExplorer = ({ initialView = 'now' }: { initialView?: ViewMode }) => {
  const { phase, notices, message, retry } = useNotices()
  const [filters, setFilters] = useState<NoticeFilters>({ ...defaults, view: initialView })
  const [selectedId, setSelectedId] = useState<string>()
  const [detailOpen, setDetailOpen] = useState(() => !(typeof window !== 'undefined' && window.matchMedia?.('(max-width: 760px)').matches))
  const [filterOpen, setFilterOpen] = useState(false)
  const [layout, setLayout] = useState<'split' | 'map' | 'list'>('split')
  const reference = useMemo(() => new Date(), [])
  const filtered = useMemo(() => filterNotices(notices, filters, reference), [notices, filters, reference])
  const statusCounts = useMemo(() => filterNotices(notices, { ...filters, status: statusCategories }, reference).reduce<Record<RoadStatus, number>>((counts, notice) => ({ ...counts, [notice.status]: counts[notice.status] + 1 }), { Open: 0, Partial: 0, Closed: 0, Planned: 0 }), [notices, filters, reference])
  const selected = filtered.find((notice) => notice.id === selectedId) ?? filtered[0]
  const areas = [...new Set(notices.map((notice) => notice.area))].sort()
  const set = <K extends keyof NoticeFilters>(key: K, value: NoticeFilters[K]) => setFilters((current) => ({ ...current, [key]: value }))
  const toggleStatus = (status: RoadStatus) => setFilters((current) => ({ ...current, status: current.status.includes(status) ? current.status.filter((item) => item !== status) : statusCategories.filter((item) => item === status || current.status.includes(item)) }))
  const activeFilterCount = [filters.area !== 'all', filters.status.length !== statusCategories.length, filters.source !== 'all', Boolean(filters.date)].filter(Boolean).length
  const selectNotice = (notice: RoadNotice) => { setSelectedId(notice.id); setDetailOpen(true) }

  if (phase === 'loading') return <section className="load-state" aria-live="polite"><div className="loader-lines" aria-hidden="true"><span /><span /><span /></div><h2>Loading the reviewed local dataset</h2><p>If no reviewed records exist, the interface falls back to clearly labelled demo fixtures.</p></section>
  if (phase === 'error') return <section className="load-state error" role="alert"><h2>The local dataset could not be loaded</h2><p>{message}. No road status is being shown.</p><button className="button primary" onClick={retry}><RotateCcw aria-hidden="true" />Retry</button></section>

  return <>
    <div className="explorer-controls">
      <label className="search-field"><Search aria-hidden="true" /><span className="sr-only">Search road notices</span><input value={filters.query} onChange={(event) => set('query', event.target.value)} placeholder="Search a road, route or area" /></label>
      <div className="view-tabs" role="tablist" aria-label="Notice date view">{views.map((view) => <button role="tab" aria-selected={filters.view === view.id} key={view.id} onClick={() => set('view', view.id)}>{view.label}</button>)}</div>
      <button className="filter-toggle" onClick={() => setFilterOpen((value) => !value)} aria-expanded={filterOpen} aria-controls="notice-filters"><SlidersHorizontal aria-hidden="true" />Filters{activeFilterCount > 0 && <span>{activeFilterCount}</span>}</button>
      <div id="notice-filters" className={`filters ${filterOpen ? 'open' : ''}`} aria-label="Notice filters"><span className="filter-label"><SlidersHorizontal aria-hidden="true" />Filters</span><label><span>Area</span><select value={filters.area} onChange={(event) => set('area', event.target.value)}><option value="all">All areas</option>{areas.map((area) => <option key={area}>{area}</option>)}</select></label><fieldset className="status-toggles"><legend>Status categories</legend>{statusCategories.map((status) => <button type="button" key={status} className={`status-toggle status-toggle-${status.toLowerCase()}`} aria-pressed={filters.status.includes(status)} aria-label={`${status} status, ${statusCounts[status]} reports`} onClick={() => toggleStatus(status)}><span aria-hidden="true" /><strong>{status}</strong><small>{statusCounts[status]}</small></button>)}</fieldset><label><span>Source</span><select value={filters.source} onChange={(event) => set('source', event.target.value)}><option value="all">All sources</option><option value="demo-fixture">Demo fixture</option>{officialSources.map((source) => <option value={source.id} key={source.id}>{source.name}</option>)}</select></label><label><span>Date</span><input type="date" value={filters.date} onChange={(event) => set('date', event.target.value)} /></label><button className="text-button clear-filters" onClick={() => setFilters({ ...defaults, status: [...statusCategories], view: filters.view })}>Clear filters</button></div>
      <div className="layout-switch" aria-label="Map and list layout"><button className={layout !== 'list' ? 'active' : ''} onClick={() => setLayout(layout === 'map' ? 'split' : 'map')} aria-pressed={layout !== 'list'}><Map aria-hidden="true" />Map</button><button className={layout !== 'map' ? 'active' : ''} onClick={() => setLayout(layout === 'list' ? 'split' : 'list')} aria-pressed={layout !== 'map'}><List aria-hidden="true" />List</button></div>
    </div>
    <div className={`explorer-workspace layout-${layout}`}>
      <MapPanel notices={filtered} selectedId={selected?.id} onSelect={selectNotice} />
      <div className="results-panel"><PreviewBanner notices={notices} /><div className="results-heading"><span>Road / affected segment</span><span>Status</span><span>Source</span><span>Starts</span></div><NoticeList notices={filtered} selectedId={selected?.id} onSelect={selectNotice} />{selected && detailOpen && <DetailPanel notice={selected} onClose={() => setDetailOpen(false)} />}</div>
    </div>
  </>
}
