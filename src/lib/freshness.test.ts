import { describe, expect, it } from 'vitest'
import { getDemoNotices } from '../data/notices'
import type { RoadNotice } from '../types'
import { freshnessForNotice } from './freshness'

const base = getDemoNotices(new Date('2026-08-09T12:00:00+02:00'))[1]
const notice = (overrides: Partial<RoadNotice>): RoadNotice => ({ ...base, ...overrides })

describe('notice freshness policy', () => {
  it('marks an unknown-end live report stale after 24 hours', () => expect(freshnessForNotice(notice({ lifecycle: 'live', status: 'Closed', end: null, endUnknown: true, lastVerified: '2026-08-08T10:00:00+02:00' }), new Date('2026-08-09T12:00:00+02:00')).state).toBe('stale'))
  it('keeps a distant planned notice inside a seven-day verification window', () => expect(freshnessForNotice(notice({ lifecycle: 'planned', status: 'Planned', start: '2026-08-20T08:00:00+02:00', end: '2026-08-20T18:00:00+02:00', endUnknown: false, lastVerified: '2026-08-05T12:00:00+02:00' }), new Date('2026-08-09T12:00:00+02:00')).thresholdHours).toBe(168))
  it('switches planned notices to the 24-hour window during the final seven days', () => expect(freshnessForNotice(notice({ lifecycle: 'planned', status: 'Planned', start: '2026-08-12T08:00:00+02:00', end: '2026-08-12T18:00:00+02:00', endUnknown: false, lastVerified: '2026-08-08T10:00:00+02:00' }), new Date('2026-08-09T12:00:00+02:00')).state).toBe('stale'))
  it('reports known-ended notices as expired regardless of verification age', () => expect(freshnessForNotice(notice({ end: '2026-08-08T18:00:00+02:00', endUnknown: false }), new Date('2026-08-09T12:00:00+02:00')).state).toBe('expired'))
})
