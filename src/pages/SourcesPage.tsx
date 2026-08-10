import { CheckCircle2, CircleAlert, ExternalLink, RefreshCw } from 'lucide-react'
import { officialSources } from '../data/sources'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useAllSourceHealth } from '../hooks/useSourceHealth'
import { formatDateTime } from '../lib/dates'

const healthLabel = { fresh: 'Fresh baseline', changed: 'Review required', available: 'Reachable', error: 'Check failed', 'not-checked': 'Not checked' }
export const SourcesPage = () => {
  useDocumentMeta('Official source registry — Is The Road Open?', 'The official source families monitored by the local road-notice review workflow.')
  const monitored = useAllSourceHealth()
  return <main id="main" className="reading-page"><div className="intro"><h1>Official source registry</h1><p>These links are source families, not a claim that every notice has been ingested. Coverage and update styles differ.</p></div>
    <section className="source-monitor" aria-labelledby="monitor-title"><div className="section-heading"><div><h2 id="monitor-title">Local source monitor</h2><p>Change detection creates review work; it never publishes road-status claims.</p></div><code>npm run sources:check</code></div>{monitored.length ? <div className="source-monitor-grid">{monitored.map((source) => <article key={source.id}><div className={`monitor-state monitor-${source.status}`}>{source.status === 'fresh' || source.status === 'available' ? <CheckCircle2 aria-hidden="true" /> : source.status === 'changed' || source.status === 'error' ? <CircleAlert aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}<strong>{healthLabel[source.status]}</strong></div><h3>{source.name}</h3><dl><div><dt>Last checked</dt><dd>{source.lastCheckedAt ? formatDateTime(source.lastCheckedAt) : 'Not recorded'}</dd></div><div><dt>Next check</dt><dd>{source.nextCheckAt ? formatDateTime(source.nextCheckAt) : 'Not scheduled'}</dd></div><div><dt>Cadence</dt><dd>{source.cadenceHours === 24 ? 'Daily' : `Every ${source.cadenceHours / 24} days`}</dd></div></dl><p>{source.message}</p><a href={source.url} target="_blank" rel="noreferrer">Open source <ExternalLink aria-hidden="true" /></a></article>)}</div> : <p className="monitor-empty">No local monitor run has been recorded. Run <code>npm run sources:check:offline</code> to verify the retained baseline without network access.</p>}</section>
    <div className="source-table" role="list">{officialSources.map((source) => <article key={source.id} role="listitem"><div><h2>{source.name}</h2><p>{source.coverage}</p></div><div><strong>{source.formats.join(' · ')}</strong><span>{source.note}</span></div><a href={source.url} target="_blank" rel="noreferrer">Open official source <ExternalLink aria-hidden="true" /></a></article>)}</div></main>
}
