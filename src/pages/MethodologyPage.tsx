import { Link } from 'react-router-dom'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

export const MethodologyPage = () => {
  useDocumentMeta(
    'How we verify road notices',
    'How official notices are monitored, ingested, normalized, reviewed, expired and preserved with provenance.',
  )

  return (
    <main id="main" className="reading-page">
      <div className="intro">
        <h1>How we verify</h1>
        <p>Extraction is evidence, not publication. Every public record must point back to a rendered official source.</p>
      </div>
      <section>
        <h2>Publication gate</h2>
        <ol className="method-steps">
          <li><strong>Collect</strong><span>Save the original HTML, PDF or image notice and compute a SHA-256 fingerprint.</span></li>
          <li><strong>Extract</strong><span>Bounded parsers suggest fields. OCR and ambiguous PDFs remain unreviewed.</span></li>
          <li><strong>Review</strong><span>A local reviewer confirms road, segment, status, dates, cause, any stated alternative and canonical source URL against the rendered notice.</span></li>
          <li><strong>Publish locally</strong><span>Only validated records enter <code>reviewed-notices.json</code>. Every decision is appended to the provenance ledger.</span></li>
          <li><strong>Expire</strong><span>A known end time removes a notice from live views automatically. It remains in History; unknown ends require reverification.</span></li>
        </ol>
      </section>
      <section>
        <h2>Freshness and source changes</h2>
        <p>The local monitor checks six configured official source pages. Live and unknown-end reports become stale after 24 hours; planned reports more than seven days away use a seven-day window and move to 24-hour checks as their start approaches.</p>
        <p>A changed page or linked notice image creates a comparison item for human review. It does not alter a road status. Interactive discovery sources are checked for reachability only, which is never treated as evidence that a road is open or closed.</p>
        <Link className="button secondary" to="/sources">Inspect source health</Link>
      </section>
      <section>
        <h2>Alternative routes are never inferred</h2>
        <p>An alternative or diversion appears only when the cited official notice explicitly supplies it. When none is supplied, the detail panel says so; the service does not calculate or recommend an uncited route.</p>
      </section>
      <section>
        <h2>First reviewed snapshot</h2>
        <p>The local release includes manually reviewed Western Cape Government image updates, a WCG N9 roadworks notice and current MyCiTi planned disruptions. Exact evidence files and SHA-256 fingerprints are retained locally. Unknown start or end dates remain visibly labelled instead of being silently guessed.</p>
      </section>
      <section id="fixtures">
        <h2>Fixtures are never official claims</h2>
        <p>Demonstration records are generated only as an empty-dataset fallback. They carry <strong>demo: true</strong>, an unreviewed confidence label and a visible safety banner; reviewed records suppress the fallback.</p>
      </section>
      <section>
        <h2>What “Open” means here</h2>
        <p>An Open state can only mean that a cited source explicitly reported a road as reopened or open. It never means that this service assessed conditions or that a route is safe.</p>
        <Link className="button secondary" to="/review">Open local review queue</Link>
      </section>
    </main>
  )
}
