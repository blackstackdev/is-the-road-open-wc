import type { RoadNotice } from '../types'
import { isExpired } from './dates'

export type FreshnessState = 'fresh' | 'stale' | 'expired'
export interface FreshnessResult { state: FreshnessState; label: string; thresholdHours: number; ageHours: number; explanation: string }

export const freshnessForNotice = (notice: RoadNotice, reference = new Date()): FreshnessResult => {
  const ageHours = Math.max(0, (reference.getTime() - new Date(notice.lastVerified).getTime()) / 3_600_000)
  if (isExpired(notice, reference)) return { state: 'expired', label: 'Expired', thresholdHours: 0, ageHours, explanation: 'The cited notice has a known end time that has passed; it remains available in History.' }
  const startDistanceDays = (new Date(notice.start).getTime() - reference.getTime()) / 86_400_000
  const planned = notice.lifecycle === 'planned' || notice.status === 'Planned'
  const thresholdHours = planned && startDistanceDays > 7 ? 168 : 24
  if (ageHours > thresholdHours) return { state: 'stale', label: 'Verification overdue', thresholdHours, ageHours, explanation: `This report has not been re-verified within its ${thresholdHours === 24 ? '24-hour' : '7-day'} policy window. Check the cited source before travel.` }
  return { state: 'fresh', label: 'Within verification window', thresholdHours, ageHours, explanation: `Last verification is within the ${thresholdHours === 24 ? '24-hour' : '7-day'} policy window. This is still not a route-safety assessment.` }
}
