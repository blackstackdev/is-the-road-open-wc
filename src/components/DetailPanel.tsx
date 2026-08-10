import { Clock3, ExternalLink, Info, Navigation, RefreshCw, X } from 'lucide-react'
import { useSourceHealth } from '../hooks/useSourceHealth'
import { formatDateTime } from '../lib/dates'
import { freshnessForNotice } from '../lib/freshness'
import type { RoadNotice } from '../types'
import { RouteShield } from './Brand'
import { StatusBadge } from './StatusBadge'

export const DetailPanel = ({ notice, onClose }: { notice: RoadNotice; onClose?: () => void }) => {
  const freshness = freshnessForNotice(notice), sourceHealth = useSourceHealth(notice.sourceId, notice.sourceUrl)
  const operationalState = sourceHealth?.reviewRequired ? 'changed' : freshness.state
  const operationalLabel = sourceHealth?.reviewRequired ? 'Source changed — review required' : freshness.label
  const operationalExplanation = sourceHealth?.reviewRequired ? sourceHealth.message : freshness.explanation
  return <section className="detail-panel" aria-labelledby="detail-title">
    <div className="detail-handle" aria-hidden="true" />
    <header><RouteShield route={notice.route} /><div><h2 id="detail-title">{notice.road}</h2><p>{notice.segment}</p></div><StatusBadge status={notice.status} />{onClose && <button className="icon-button detail-close" onClick={onClose} aria-label="Close road detail"><X /></button>}</header>
    <div className="record-state-line"><span className="fixture-stamp">{notice.demo ? 'Demo fixture · unpublished claim' : 'Reviewed official-source report'}</span><span className={`freshness-badge freshness-${operationalState}`}><Clock3 aria-hidden="true" />{operationalLabel}</span></div>
    {(operationalState === 'stale' || operationalState === 'changed') && <p className={`verification-warning verification-${operationalState}`} role="alert"><RefreshCw aria-hidden="true" />{operationalExplanation}</p>}
    <section className={`alternative-route ${notice.officialAlternative ? 'provided' : 'unavailable'}`} aria-labelledby="alternative-route-title"><Navigation aria-hidden="true" /><div><h3 id="alternative-route-title">Official alternative / diversion</h3>{notice.officialAlternative ? <><p>{notice.officialAlternative}</p><a href={notice.sourceUrl} target={notice.demo ? undefined : '_blank'} rel={notice.demo ? undefined : 'noreferrer'}>Verify with the cited notice <ExternalLink size={13} aria-hidden="true" /></a></> : <p>No official alternative route was supplied in this cited notice. Check the authority's latest update before travel; nearby roads may also be affected.</p>}</div></section>
    <dl className="detail-grid"><div><dt>Affected segment</dt><dd>{notice.segment}</dd></div><div><dt>Start</dt><dd>{notice.startText ?? formatDateTime(notice.start)}{notice.startUnknown && <small>Exact start not stated by source.</small>}</dd></div><div><dt>End</dt><dd>{notice.endText ?? (notice.endUnknown ? 'Unknown' : formatDateTime(notice.end))}</dd></div><div><dt>Cause / event</dt><dd>{notice.cause}</dd></div><div><dt>Official source</dt><dd>{notice.sourceName}</dd></div><div><dt>Last verified</dt><dd>{formatDateTime(notice.lastVerified)}<small>Human verification of the published fields.</small></dd></div><div><dt>{sourceHealth?.checkMode === 'offline-baseline' ? 'Baseline checked' : 'Last checked'}</dt><dd>{sourceHealth?.lastCheckedAt ? formatDateTime(sourceHealth.lastCheckedAt) : 'No monitor check recorded'}<small>{sourceHealth?.message ?? 'Run the local source checker to compare official-source evidence.'}</small></dd></div><div><dt>Confidence / lifecycle</dt><dd>{notice.confidence} · {notice.lifecycle}</dd></div><div><dt>Map location</dt><dd>{notice.coordinateNote ?? 'Coordinate supplied with the record.'}</dd></div><div><dt>Source notice</dt><dd><a href={notice.sourceUrl} target={notice.demo ? undefined : '_blank'} rel={notice.demo ? undefined : 'noreferrer'}>{notice.demo ? 'Fixture methodology' : 'Open official notice'} <ExternalLink size={14} aria-hidden="true" /></a></dd></div></dl>
    <div className="provenance-ledger"><h3>Provenance ledger</h3><ol>{notice.provenance.map((event, index) => <li key={`${event.at}-${index}`}><time dateTime={event.at}>{formatDateTime(event.at)}</time><strong>{event.event}</strong><span>{event.detail}</span></li>)}</ol></div>
    <p className="safety-note"><Info aria-hidden="true" />This service reports cited notices. It does not confirm that a route is safe.</p>
  </section>
}
