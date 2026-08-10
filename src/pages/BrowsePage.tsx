import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { DetailPanel } from '../components/DetailPanel'
import { NoticeList } from '../components/NoticeList'
import { PreviewBanner } from '../components/PreviewBanner'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useNotices } from '../hooks/useNotices'

export const BrowsePage = ({ kind }: { kind: 'route' | 'area' }) => {
  const params = useParams(), value = decodeURIComponent(kind === 'route' ? params.routeId ?? '' : params.areaSlug?.replaceAll('-', ' ') ?? '')
  const titleValue = kind === 'route' ? value.toUpperCase() : value.replace(/\b\w/g, (letter) => letter.toUpperCase())
  const { phase, notices: allNotices, message } = useNotices()
  const notices = useMemo(() => allNotices.filter((notice) => kind === 'route' ? notice.route.toLowerCase() === value.toLowerCase() : notice.area.toLowerCase().includes(value.toLowerCase())), [allNotices, kind, value])
  const [selectedId, setSelectedId] = useState<string>()
  const selected = notices.find((notice) => notice.id === selectedId) ?? notices[0]
  useDocumentMeta(`${titleValue} road notices — Western Cape`, `Source-linked ${titleValue} road notice index with provenance and history.`)
  if (phase === 'loading') return <main id="main" className="browse-page"><div className="load-state"><h1>Loading {titleValue} notices</h1></div></main>
  if (phase === 'error') return <main id="main" className="browse-page"><div className="empty-state"><h1>Dataset unavailable</h1><p>{message}. No road status is being shown.</p></div></main>
  return <main id="main" className="browse-page"><div className="intro"><h1>{titleValue} road notices</h1><p>Current, planned and historical records for this {kind}. Confirm each notice with its cited authority before travel.</p></div><PreviewBanner notices={allNotices} />{notices.length ? <><NoticeList notices={notices} selectedId={selected?.id} onSelect={(notice) => setSelectedId(notice.id)} />{selected && <DetailPanel notice={selected} />}</> : <div className="empty-state"><h2>No matching records for this {kind}</h2><p>The absence of a record is not confirmation that a route is open or safe.</p><Link className="button primary" to="/">Search all notices</Link></div>}</main>
}
