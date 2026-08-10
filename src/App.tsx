import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { BrowsePage } from './pages/BrowsePage'
import { AgentPage } from './pages/AgentPage'
import { EmbedPage } from './pages/EmbedPage'
import { HomePage } from './pages/HomePage'
import { MethodologyPage } from './pages/MethodologyPage'
import { ReviewPage } from './pages/ReviewPage'
import { SourcesPage } from './pages/SourcesPage'
import { WeekendPage } from './pages/WeekendPage'
import { WidgetPage } from './pages/WidgetPage'

const NotFound = () => <main id="main" className="reading-page"><div className="empty-state"><span className="empty-route">404</span><h1>That road ends here</h1><p>The requested page was not found. No road status can be inferred from this error.</p><a className="button primary" href="/">Return to road status</a></div></main>

export default function App() {
  const widget = useLocation().pathname === '/widget'
  return <><a className="skip-link" href="#main">Skip to main content</a>{!widget && <Header />}<Routes><Route path="/" element={<HomePage />} /><Route path="/planned" element={<HomePage view="planned" />} /><Route path="/history" element={<HomePage view="history" />} /><Route path="/cape-town/road-closures-this-weekend" element={<WeekendPage />} /><Route path="/route/:routeId" element={<BrowsePage kind="route" />} /><Route path="/area/:areaSlug" element={<BrowsePage kind="area" />} /><Route path="/embed" element={<EmbedPage />} /><Route path="/widget" element={<WidgetPage />} /><Route path="/sources" element={<SourcesPage />} /><Route path="/agent" element={<AgentPage />} /><Route path="/methodology" element={<MethodologyPage />} /><Route path="/review" element={<ReviewPage />} /><Route path="/this-weekend" element={<Navigate to="/cape-town/road-closures-this-weekend" replace />} /><Route path="*" element={<NotFound />} /></Routes>{!widget && <Footer />}</>
}
