import { NoticeExplorer } from '../components/NoticeExplorer'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import type { ViewMode } from '../types'

export const HomePage = ({ view = 'now' }: { view?: ViewMode }) => {
  const title = view === 'planned' ? 'Planned Western Cape road notices' : view === 'history' ? 'Road notice history — Western Cape' : 'Is The Road Open? — Western Cape'
  useDocumentMeta(title, 'Search source-linked Western Cape road notices. Confirm every notice with the cited authority before travel.')
  return <main id="main"><section className="intro"><h1>{view === 'planned' ? 'Planned road notices' : view === 'history' ? 'Road notice history' : 'What do official sources report?'}</h1><p>{view === 'history' ? 'Expired reviewed notices leave the live view automatically and remain available here for provenance.' : 'Search current and planned road notices across the Western Cape. Always confirm with the cited authority before travel.'}</p></section><NoticeExplorer initialView={view} /></main>
}
