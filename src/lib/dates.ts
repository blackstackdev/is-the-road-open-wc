import type { RoadNotice, ViewMode } from '../types'

const DAY = 86_400_000
export const toLocalIso = (date: Date) => { const p = (v: number) => String(v).padStart(2, '0'); return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}:00` }
export const addDays = (date: Date, amount: number) => new Date(date.getTime() + amount * DAY)
export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
export const getWeekendWindow = (reference: Date) => { const start = startOfDay(reference); const saturday = addDays(start, (6 - start.getDay() + 7) % 7); return { start: saturday, end: addDays(saturday, 2) } }
export const isExpired = (notice: Pick<RoadNotice, 'end' | 'endUnknown' | 'start'>, reference: Date) => !notice.endUnknown && notice.end !== null && new Date(notice.end).getTime() < reference.getTime()
export const isActiveAt = (notice: Pick<RoadNotice, 'start' | 'end' | 'endUnknown'>, reference: Date) => { const end = notice.endUnknown || notice.end === null ? Infinity : new Date(notice.end).getTime(); return new Date(notice.start).getTime() <= reference.getTime() && end >= reference.getTime() }
export const noticeInView = (notice: RoadNotice, view: ViewMode, reference: Date) => {
  const start = new Date(notice.start).getTime()
  if (view === 'history') return isExpired(notice, reference) || notice.lifecycle === 'historical'
  if (isExpired(notice, reference)) return false
  if (view === 'now') return isActiveAt(notice, reference)
  if (view === 'planned') return start > reference.getTime() || notice.status === 'Planned'
  const weekend = getWeekendWindow(reference)
  const end = notice.endUnknown || notice.end === null ? Infinity : new Date(notice.end).getTime()
  return start < weekend.end.getTime() && end >= weekend.start.getTime()
}
export const formatDateTime = (value: string | null) => value ? new Intl.DateTimeFormat('en-ZA', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : 'Unknown'
export const formatWeekendRange = (reference: Date) => { const range = getWeekendWindow(reference); const f = new Intl.DateTimeFormat('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }); return `${f.format(range.start)} – ${f.format(addDays(range.end, -1))}` }
