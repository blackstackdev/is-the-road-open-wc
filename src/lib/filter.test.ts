import { describe, expect, it } from 'vitest'
import { getDemoNotices } from '../data/notices'
import { filterNotices } from './filter'

const reference = new Date('2026-08-09T12:00:00'), notices = getDemoNotices(reference)
describe('filtering', () => {
  it('matches route, area and multiple enabled statuses together', () => expect(filterNotices(notices, { query: 'R44', area: 'Helderberg', status: ['Partial', 'Closed'], source: 'all', date: '', view: 'weekend' }, reference).map((item) => item.id)).toEqual(['fixture-r44-clarence-drive']))
  it('searches affected segments', () => expect(filterNotices(notices, { query: 'airport', area: 'all', status: ['Open', 'Partial', 'Closed', 'Planned'], source: 'all', date: '', view: 'planned' }, reference)[0].route).toBe('N2'))
  it('filters by date overlap', () => expect(filterNotices(notices, { query: '', area: 'all', status: ['Open', 'Partial', 'Closed', 'Planned'], source: 'all', date: '2026-08-15', view: 'weekend' }, reference)).toHaveLength(2))
  it('returns a useful empty result for incompatible filters', () => expect(filterNotices(notices, { query: 'N2', area: 'West Coast', status: ['Closed'], source: 'all', date: '', view: 'now' }, reference)).toHaveLength(0))
  it('returns no records when every status category is toggled off', () => expect(filterNotices(notices, { query: '', area: 'all', status: [], source: 'all', date: '', view: 'now' }, reference)).toHaveLength(0))
})
