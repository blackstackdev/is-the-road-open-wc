import { ChevronRight, ClockAlert } from 'lucide-react'
import { formatDateTime } from '../lib/dates'
import { freshnessForNotice } from '../lib/freshness'
import type { RoadNotice } from '../types'
import { RouteShield } from './Brand'
import { StatusBadge } from './StatusBadge'

export const NoticeList = ({ notices, selectedId, onSelect }: { notices: RoadNotice[]; selectedId?: string; onSelect: (notice: RoadNotice) => void }) => {
  if (!notices.length) return <div className="empty-state"><span className="empty-route" aria-hidden="true">0</span><h2>No matching notices</h2><p>Try clearing a filter or choose another date view. An empty result is not confirmation that a route is safe.</p></div>
  const reference = new Date()
  return <div className="notice-list" role="list" aria-label="Road notices">{notices.map((notice) => {
    const freshness = freshnessForNotice(notice, reference)
    return <button type="button" role="listitem" key={notice.id} className={`notice-row status-rail-${notice.status.toLowerCase()} ${notice.id === selectedId ? 'selected' : ''}`} onClick={() => onSelect(notice)} aria-pressed={notice.id === selectedId}><RouteShield route={notice.route} /><span className="notice-main"><strong>{notice.road}</strong><small>{notice.segment}</small></span><span className="notice-meta"><StatusBadge status={notice.status} />{freshness.state === 'stale' && <small className="freshness-mini"><ClockAlert aria-hidden="true" />Verify</small>}</span><small className="notice-source">{notice.demo ? 'Demo fixture' : notice.sourceName}</small><time dateTime={notice.start}>{notice.startText ?? formatDateTime(notice.start)}</time><ChevronRight aria-hidden="true" /></button>
  })}</div>
}
