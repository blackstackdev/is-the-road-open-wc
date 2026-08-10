import { createHash } from 'node:crypto'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const root = process.cwd()
const readJson = async (path) => JSON.parse(await readFile(join(root, path), 'utf8'))
const wcg = await readJson('data/source-snapshots/wcg-storm-2026-07-30.json')
const supplements = await readJson('data/source-snapshots/supplements-2026-08-09.json')

const hashFile = async (path) => createHash('sha256').update(await readFile(join(root, path))).digest('hex')
for (const item of [...wcg.evidence, ...supplements.evidence]) {
  const actual = await hashFile(item.file)
  if (actual !== item.sha256) throw new Error(`Evidence hash mismatch for ${item.file}: expected ${item.sha256}, received ${actual}`)
}

const slug = (value) => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const coordinateNote = 'Approximate area centroid for map orientation; the official notice does not supply a point coordinate.'
const statusOrder = { Closed: 0, Partial: 1, Planned: 2, Open: 3 }

const wcgNotices = wcg.records.map((record) => ({
  id: `wcg-2026-07-30-${slug(record.route)}-${slug(record.road)}-${slug(record.area)}`,
  road: record.road,
  route: record.route,
  segment: record.segment,
  area: record.area,
  status: record.status,
  start: wcg.source.issuedAt,
  startUnknown: true,
  startText: 'Reported in the 30 July 2026 update; original status start not stated',
  end: null,
  endUnknown: true,
  endText: record.status === 'Closed' ? 'Unknown — official image says closed until further notice' : 'Not stated in the official update',
  cause: `Storm-related road update — source reports: ${record.sourceStatus}`,
  sourceId: wcg.source.id,
  sourceName: wcg.source.name,
  sourceUrl: wcg.source.url,
  publishedAt: wcg.source.issuedAt,
  lastVerified: wcg.source.reviewedAt,
  confidence: 'Reviewed',
  lifecycle: 'live',
  coordinates: record.coordinates,
  coordinateNote,
  demo: false,
  fixtureNote: '',
  provenance: [
    { at: wcg.source.issuedAt, actor: 'Western Cape Government', event: 'Official image update published', detail: `${record.route} ${record.road}: ${record.sourceStatus}.` },
    { at: wcg.source.reviewedAt, actor: 'local-reviewer', event: 'Rendered evidence visually reviewed', detail: 'Road, segment and colour-coded source status manually confirmed against retained official images; OCR was not publication authority.' },
    { at: wcg.source.reviewedAt, actor: 'normalizer(local)', event: 'Published to reviewed local dataset', detail: coordinateNote }
  ]
}))

const supplementNotices = supplements.records.map((record) => ({
  ...record,
  lastVerified: supplements.reviewedAt,
  confidence: 'Reviewed',
  coordinateNote,
  demo: false,
  fixtureNote: '',
  provenance: [
    { at: record.publishedAt, actor: record.sourceName, event: 'Official HTML notice published', detail: record.sourceStatus },
    { at: supplements.reviewedAt, actor: 'local-reviewer', event: 'Rendered evidence visually reviewed', detail: 'Normalized fields manually confirmed against the retained official HTML snapshot.' },
    { at: supplements.reviewedAt, actor: 'normalizer(local)', event: 'Published to reviewed local dataset', detail: `${coordinateNote}${record.startUnknown ? ' Approximate date bounds are labelled in the UI.' : ''}` }
  ]
}))

const notices = [...wcgNotices, ...supplementNotices].sort((a, b) => statusOrder[a.status] - statusOrder[b.status] || a.area.localeCompare(b.area) || a.route.localeCompare(b.route))
const ids = new Set()
for (const notice of notices) {
  if (ids.has(notice.id)) throw new Error(`Duplicate reviewed notice id: ${notice.id}`)
  ids.add(notice.id)
}

const envelope = {
  schemaVersion: 1,
  generatedAt: supplements.reviewedAt,
  notice: 'Reviewed local snapshot of cited official reports. It does not confirm that any route is safe. Unknown-end records require re-verification.',
  sourceSnapshots: ['data/source-snapshots/wcg-storm-2026-07-30.json', 'data/source-snapshots/supplements-2026-08-09.json'],
  notices
}
const output = join(root, 'public', 'data', 'reviewed-notices.json')
const temporary = `${output}.tmp`
await writeFile(temporary, `${JSON.stringify(envelope, null, 2)}\n`, 'utf8')
await rename(temporary, output)

const counts = notices.reduce((result, notice) => ({ ...result, [notice.status]: (result[notice.status] ?? 0) + 1 }), {})
console.log(`Published ${notices.length} reviewed notice(s): ${JSON.stringify(counts)}.`)
