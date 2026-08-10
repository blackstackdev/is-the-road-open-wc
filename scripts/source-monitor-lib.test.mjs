import { describe, expect, it } from 'vitest'
import { canonicalizeHtml, compositeFingerprint, extractLinkedAssetUrls, fingerprintContent, makeQueueItem, nextCheckAt, summarizeChange } from './source-monitor-lib.mjs'

describe('source monitor primitives', () => {
  it('removes scripts, styles and volatile attributes before hashing HTML', () => {
    const a = '<main nonce="one"><h1>Road closed</h1><script>now=1</script></main>'
    const b = '<main nonce="two"><h1>Road   closed</h1><style>.x{}</style></main>'
    expect(canonicalizeHtml(a)).toBe('Road closed')
    expect(fingerprintContent(Buffer.from(a))).toBe(fingerprintContent(Buffer.from(b)))
  })
  it('calculates the next check from the configured cadence', () => expect(nextCheckAt('2026-08-09T06:00:00.000Z', 24)).toBe('2026-08-10T06:00:00.000Z'))
  it('includes linked image bytes in the composite evidence fingerprint', () => expect(compositeFingerprint(Buffer.from('<p>same</p>'), 'html', [Buffer.from('one')])).not.toBe(compositeFingerprint(Buffer.from('<p>same</p>'), 'html', [Buffer.from('two')])) )
  it('extracts only the bounded official linked-image set', () => expect(extractLinkedAssetUrls('<img src="https://assets.gov/a.jpg"><img src="/b.jpg"><img src="https://assets.gov/c.jpg">', 'https://example.gov/page', 'assets.gov', 1)).toEqual(['https://assets.gov/a.jpg']))
  it('creates a non-publishing review item with both evidence hashes', () => {
    const item = makeQueueItem({ source: { id: 'official', name: 'Official source', url: 'https://example.gov', format: 'html', reviewMethod: 'Compare fields.' }, hash: 'a'.repeat(64), previousHash: 'b'.repeat(64), snapshotFile: 'data/source-monitor/current.html', previousSnapshotFile: 'data/source-monitor/previous.html', checkedAt: '2026-08-09T06:00:00.000Z', changeSummary: 'Changed.' })
    expect(item.state).toBe('Needs review')
    expect(item.draft.demo).toBe(true)
    expect(item.ledger[0].detail).toContain('No public record was changed')
  })
  it('summarizes normalized differences without claiming a road-status change', () => expect(summarizeChange('<p>Road open</p>', '<p>Road closed</p>')).toContain('Human rendered-source review required'))
})
