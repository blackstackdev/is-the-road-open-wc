import { describe, expect, it } from 'vitest'
import { detectStatus, extractRoute, normalizeTextExtraction, validateRawNotice } from './normalize'

describe('notice normalization', () => {
  it('detects route and bounded status suggestions', () => { expect(extractRoute('Road works on the r44')).toBe('R44'); expect(detectStatus('The road reopened to traffic')).toBe('Open'); expect(normalizeTextExtraction('Planned closure on N2')).toMatchObject({ route: 'N2', status: 'Planned', confidence: 'Unreviewed' }) })
  it('does not manufacture a status from ambiguous text', () => expect(detectStatus('Weather update for the district')).toBeNull())
  it('requires provenance-critical fields', () => { expect(validateRawNotice({ road: 'N2', segment: '', status: 'Closed', start: 'bad', sourceUrl: 'capetown.gov.za', confidence: 'Unreviewed', lifecycle: 'demo' })).toEqual(expect.arrayContaining(['affected segment or area is required', 'start must be an ISO date', 'canonical source URL must use http or https'])) })
})
