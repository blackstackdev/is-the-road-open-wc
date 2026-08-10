import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { DetailPanel } from '../components/DetailPanel'
import { NoticeList } from '../components/NoticeList'
import { MapPanel } from '../components/MapPanel'
import { PreviewBanner } from '../components/PreviewBanner'
import { officialSources } from '../data/sources'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useNotices } from '../hooks/useNotices'
import { formatWeekendRange, noticeInView } from '../lib/dates'

export const WeekendPage = () => {
  useDocumentMeta('Cape Town road closures this weekend', 'A source-linked index of reviewed notices scheduled for this weekend. Confirm every notice with the cited authority.')
  const reference = useMemo(() => new Date(), [])
  const { phase, notices: allNotices, message } = useNotices()
  const notices = useMemo(() => allNotices.filter((notice) => noticeInView(notice, 'weekend', reference)), [allNotices, reference])
  const [selectedId, setSelectedId] = useState<string>()
  const selected = notices.find((notice) => notice.id === selectedId) ?? notices[0]
  if (phase === 'loading') return <main id="main" className="seo-layout"><section className="load-state"><h1>Loading weekend notices</h1></section></main>
  if (phase === 'error') return <main id="main" className="seo-layout"><section className="empty-state"><h1>Dataset unavailable</h1><p>{message}. No road status is being shown.</p></section></main>
  return <main id="main" className="seo-layout"><section className="seo-content"><div className="intro"><h1>Cape Town road closures this weekend</h1><p>A source-linked index of notices scheduled for this weekend. Confirm every notice with the cited authority before travel.</p><div className="date-line"><time>{formatWeekendRange(reference)}</time><span>Updated from reviewed sources</span><em>{notices.length} matching {notices.length === 1 ? 'record' : 'records'}</em></div></div><PreviewBanner notices={allNotices} /><section className="day-group"><h2>Saturday & Sunday</h2><NoticeList notices={notices} selectedId={selected?.id} onSelect={(notice) => setSelectedId(notice.id)} />{selected && <DetailPanel notice={selected} />}</section></section><aside className="context-rail"><h2>Western Cape notice map</h2><div className="seo-mini-map"><MapPanel notices={notices} selectedId={selected?.id} onSelect={(notice) => setSelectedId(notice.id)} /></div><h2>Browse by area</h2>{['Cape Town', 'Cape Winelands', 'Garden Route', 'West Coast', 'Central Karoo'].map((area) => <Link key={area} to={`/area/${area.toLowerCase().replaceAll(' ', '-')}`}>{area}<span>→</span></Link>)}<h2>Browse by route</h2><div className="route-links">{['MR191', 'MR279', 'DR1487', 'CBD'].map((route) => <Link key={route} to={`/route/${route.toLowerCase()}`}>{route}</Link>)}</div><h2>Source families</h2>{officialSources.slice(0, 3).map((source) => <a key={source.id} href={source.url} target="_blank" rel="noreferrer">{source.name}<span>↗</span></a>)}<Link className="widget-callout" to="/embed">Need the widget? Get the embed code.</Link></aside></main>
}
