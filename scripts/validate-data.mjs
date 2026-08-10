import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const path = join(process.cwd(), 'public', 'data', 'reviewed-notices.json')
const data = JSON.parse(await readFile(path, 'utf8'))
const statuses = new Set(['Open', 'Partial', 'Closed', 'Planned']), confidence = new Set(['Confirmed', 'Reviewed']), lifecycles = new Set(['live', 'planned', 'historical']), errors = [], ids = new Set()
if (data.schemaVersion !== 1 || !Array.isArray(data.notices)) errors.push('dataset envelope must use schemaVersion 1 and a notices array')
for (const [index, notice] of (data.notices ?? []).entries()) {
  const at = `notices[${index}]`
  for (const field of ['id', 'road', 'route', 'segment', 'area', 'start', 'cause', 'sourceId', 'sourceName', 'sourceUrl', 'publishedAt', 'lastVerified', 'coordinateNote']) if (typeof notice[field] !== 'string' || !notice[field]) errors.push(`${at}.${field} is required`)
  if (ids.has(notice.id)) errors.push(`${at}.id duplicates ${notice.id}`); else ids.add(notice.id)
  if (!statuses.has(notice.status)) errors.push(`${at}.status is invalid`)
  if (!confidence.has(notice.confidence)) errors.push(`${at}.confidence must be Confirmed or Reviewed`)
  if (!lifecycles.has(notice.lifecycle)) errors.push(`${at}.lifecycle is invalid`)
  if (notice.demo) errors.push(`${at} cannot contain demo:true in the reviewed dataset`)
  if (!/^https?:\/\//.test(notice.sourceUrl ?? '')) errors.push(`${at}.sourceUrl must be a canonical http(s) URL`)
  if (notice.officialAlternative !== undefined && (typeof notice.officialAlternative !== 'string' || !notice.officialAlternative.trim())) errors.push(`${at}.officialAlternative must be a non-empty source-backed string when provided`)
  if (Number.isNaN(Date.parse(notice.start ?? ''))) errors.push(`${at}.start must be an ISO date`)
  if (typeof notice.startUnknown !== 'boolean') errors.push(`${at}.startUnknown must be boolean`)
  if (typeof notice.endUnknown !== 'boolean') errors.push(`${at}.endUnknown must be boolean`)
  if (notice.end != null && Number.isNaN(Date.parse(notice.end))) errors.push(`${at}.end must be null or an ISO date`)
  if (notice.endUnknown && notice.end !== null) errors.push(`${at}.end must be null when endUnknown is true`)
  if (!notice.endUnknown && (notice.end === null || Number.isNaN(Date.parse(notice.end)))) errors.push(`${at}.end is required when endUnknown is false`)
  if (notice.end && Date.parse(notice.end) < Date.parse(notice.start)) errors.push(`${at}.end cannot be before start`)
  if (!Array.isArray(notice.coordinates) || notice.coordinates.length !== 2 || !notice.coordinates.every(Number.isFinite) || Math.abs(notice.coordinates[0]) > 90 || Math.abs(notice.coordinates[1]) > 180) errors.push(`${at}.coordinates must be a valid [lat, lon] pair`)
  if (!Array.isArray(notice.provenance) || notice.provenance.length < 2) errors.push(`${at}.provenance must contain at least two events`)
  else for (const [eventIndex, event] of notice.provenance.entries()) for (const field of ['at', 'actor', 'event', 'detail']) if (typeof event[field] !== 'string' || !event[field]) errors.push(`${at}.provenance[${eventIndex}].${field} is required`)
}
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1 } else console.log(`Dataset valid: ${data.notices.length} reviewed notice(s).`)
