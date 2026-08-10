import { ExternalLink } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { NoticeList } from '../components/NoticeList'
import { PreviewBanner } from '../components/PreviewBanner'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useNotices } from '../hooks/useNotices'
import { noticeInView } from '../lib/dates'

export const WidgetPage = () => {
  useDocumentMeta('Western Cape road-status widget', 'Embeddable, source-linked road notice list.')
  const [params] = useSearchParams(), area = params.get('area') ?? '', route = params.get('route') ?? '', limit = Math.min(10, Math.max(1, Number(params.get('limit')) || 4))
  const { phase, notices: allNotices, message } = useNotices()
  const reference = new Date()
  const notices = allNotices.filter((notice) => noticeInView(notice, 'now', reference) && (!area || notice.area.toLowerCase().includes(area.toLowerCase())) && (!route || notice.route.toLowerCase() === route.toLowerCase())).slice(0, limit)
  return <main className="widget"><header><span className="mini-shield">WC</span><div><strong>Is The Road Open?</strong><small>Western Cape</small></div><a href="/" target="_blank">Open full map <ExternalLink /></a></header>{phase === 'loading' ? <div className="load-state"><p>Loading reviewed notices…</p></div> : phase === 'error' ? <div className="empty-state"><p>{message}. No status shown.</p></div> : <><PreviewBanner notices={allNotices} compact /><NoticeList notices={notices} onSelect={() => undefined} /></>}<footer>This widget reports cited notices; it does not confirm route safety. <Link to="/methodology" target="_blank">Sources & methodology</Link></footer></main>
}
