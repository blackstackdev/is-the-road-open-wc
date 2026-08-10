import { describe, expect, it } from 'vitest'
import dataset from '../../public/data/reviewed-notices.json'
import { isExpired, noticeInView } from '../lib/dates'
import type { RoadNotice } from '../types'

const notices = dataset.notices as RoadNotice[]

describe('reviewed official-source dataset', () => {
  it('publishes the visually reviewed snapshot without demo claims', () => {
    const counts = notices.reduce<Record<string, number>>((result, notice) => ({ ...result, [notice.status]: (result[notice.status] ?? 0) + 1 }), {})
    expect(notices).toHaveLength(95)
    expect(counts).toEqual({ Closed: 49, Partial: 21, Planned: 5, Open: 20 })
    expect(notices.every((notice) => !notice.demo && notice.confidence === 'Reviewed')).toBe(true)
  })

  it('retains source, coordinate and provenance disclosures for every record', () => {
    for (const notice of notices) {
      expect(notice.sourceUrl).toMatch(/^https:\/\//)
      expect(notice.coordinateNote).toContain('Approximate')
      expect(notice.provenance.length).toBeGreaterThanOrEqual(3)
      if (notice.startUnknown) expect(notice.startText).toBeTruthy()
      if (notice.endUnknown) expect(notice.end).toBeNull()
    }
  })

  it('publishes alternatives only when the reviewed source explicitly supplies one', () => {
    const alternatives = notices.filter((notice) => notice.officialAlternative)
    expect(alternatives).toHaveLength(2)
    expect(alternatives.every((notice) => notice.sourceId === 'myciti' && notice.officialAlternative?.includes('MyCiTi passengers'))).toBe(true)
    expect(notices.find((notice) => notice.id.includes('mr191-franschhoek-pass'))?.officialAlternative).toBeUndefined()
  })

  it('expires the known-end event notice but keeps unknown-end official reports active', () => {
    const afterEvent = new Date('2026-08-10T00:00:00+02:00')
    const event = notices.find((notice) => notice.id === 'myciti-totalsports-womens-race-2026')
    const unknownEnd = notices.find((notice) => notice.id.includes('mr191-franschhoek-pass'))
    expect(event && isExpired(event, afterEvent)).toBe(true)
    expect(event && noticeInView(event, 'history', afterEvent)).toBe(true)
    expect(unknownEnd && noticeInView(unknownEnd, 'now', afterEvent)).toBe(true)
  })
})
