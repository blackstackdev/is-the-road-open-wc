import type { NoticeFilters, RoadNotice } from '../types'
import { noticeInView } from './dates'

export const filterNotices = (notices: RoadNotice[], filters: NoticeFilters, reference = new Date()) => {
  const query = filters.query.trim().toLocaleLowerCase()
  const dateStart = filters.date ? new Date(`${filters.date}T00:00:00`).getTime() : null
  const dateEnd = dateStart === null ? null : dateStart + 86_400_000
  return notices.filter((notice) => [notice.road, notice.route, notice.segment, notice.area, notice.sourceName].join(' ').toLocaleLowerCase().includes(query)
    && noticeInView(notice, filters.view, reference)
    && (filters.area === 'all' || notice.area === filters.area)
    && filters.status.includes(notice.status)
    && (filters.source === 'all' || notice.sourceId === filters.source)
    && (dateStart === null || (new Date(notice.start).getTime() < dateEnd! && (notice.endUnknown || notice.end === null || new Date(notice.end).getTime() >= dateStart))))
}
