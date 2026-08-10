import { TriangleAlert } from 'lucide-react'
import { freshnessForNotice } from '../lib/freshness'
import type { RoadNotice } from '../types'

export const PreviewBanner = ({ notices, compact = false }: { notices: RoadNotice[]; compact?: boolean }) => {
  const hasReviewed = notices.some((notice) => !notice.demo), hasDemo = notices.some((notice) => notice.demo), staleCount = notices.filter((notice) => !notice.demo && freshnessForNotice(notice).state === 'stale').length
  const title = hasReviewed ? 'Reviewed official-source reports' : 'Demo fixtures — not live road advice'
  const detail = hasReviewed
    ? `${notices.filter((notice) => !notice.demo).length} locally reviewed records.${staleCount ? ` ${staleCount} ${staleCount === 1 ? 'report is' : 'reports are'} overdue for verification.` : ' All active reports are within their verification windows.'} Statuses still reflect cited reports, not route-safety advice.`
    : 'The reviewed dataset is empty, so clearly labelled demonstration records are shown.'
  return <div className={`preview-banner ${compact ? 'compact' : ''}`} role="note"><TriangleAlert aria-hidden="true" /><strong>{title}</strong><span>{detail}{hasReviewed && hasDemo ? ' Demo rows remain explicitly labelled.' : ''}</span></div>
}
