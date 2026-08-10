import { describe, expect, it } from 'vitest'
import { getDemoNotices } from '../data/notices'
import { isExpired, noticeInView } from './dates'

const reference = new Date('2026-08-09T12:00:00')
describe('notice lifecycle dates', () => {
  it('removes ended notices from live views and keeps them in history', () => { const expired = getDemoNotices(reference).find((notice) => notice.id === 'fixture-r27-history')!; expect(isExpired(expired, reference)).toBe(true); expect(noticeInView(expired, 'now', reference)).toBe(false); expect(noticeInView(expired, 'history', reference)).toBe(true) })
  it('keeps unknown-end notices until reviewed again and carries them into weekend overlap', () => { const notice = getDemoNotices(reference).find((item) => item.endUnknown)!; expect(isExpired(notice, new Date('2028-01-01T00:00:00'))).toBe(false); expect(noticeInView(notice, 'weekend', reference)).toBe(true) })
  it('calculates the weekend overlap instead of comparing start dates only', () => { const notice = getDemoNotices(reference)[0]; expect(noticeInView(notice, 'weekend', reference)).toBe(true) })
})
