import { access, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const root = process.cwd(), errors = []
const read = async (path) => JSON.parse(await readFile(join(root, path), 'utf8'))
const registry = await read('data/source-registry.json'), state = await read('data/source-monitor/state.json'), health = await read('public/data/source-health.json'), queue = await read('data/review-queue.json')
if (registry.schemaVersion !== 1 || !Array.isArray(registry.sources)) errors.push('source registry must use schemaVersion 1 and a sources array')
if (registry.policy?.unknownEndHours !== 24 || registry.policy?.plannedStandardHours !== 168 || registry.policy?.plannedEscalationDays !== 7 || registry.policy?.plannedEscalationHours !== 24) errors.push('source registry freshness policy is invalid')
const ids = new Set(), urls = new Set()
for (const [index, source] of (registry.sources ?? []).entries()) {
  const at = `sources[${index}]`
  for (const field of ['id', 'name', 'url', 'mode', 'format', 'reviewMethod']) if (typeof source[field] !== 'string' || !source[field]) errors.push(`${at}.${field} is required`)
  if (ids.has(source.id)) errors.push(`${at}.id duplicates ${source.id}`); else ids.add(source.id)
  if (!/^https:\/\//.test(source.url ?? '')) errors.push(`${at}.url must use https`)
  if (!['content-hash', 'availability-only'].includes(source.mode)) errors.push(`${at}.mode is invalid`)
  if (!Number.isFinite(source.cadenceHours) || source.cadenceHours <= 0) errors.push(`${at}.cadenceHours must be positive`)
  if (source.mode === 'content-hash') { if (!source.baselineFile) errors.push(`${at}.baselineFile is required`); else try { await access(join(root, source.baselineFile)) } catch { errors.push(`${at}.baselineFile does not exist`) }; for (const asset of source.baselineAssets ?? []) try { await access(join(root, asset)) } catch { errors.push(`${at}.baselineAssets contains a missing file`) }; if (source.linkedAssetPattern && (source.baselineAssets?.length ?? 0) !== source.linkedAssetLimit) errors.push(`${at}.linkedAssetLimit must match retained baselineAssets`) }
  urls.add(source.url)
}
for (const source of (state.sources ?? [])) {
  if (!ids.has(source.id)) errors.push(`monitor state contains unregistered source ${source.id}`)
  if (!['fresh', 'changed', 'available', 'error', 'not-checked'].includes(source.status)) errors.push(`monitor state ${source.id} has invalid status`)
  if (source.reviewRequired && source.status !== 'changed' && source.status !== 'error') errors.push(`monitor state ${source.id} reviewRequired conflicts with status`)
}
for (const source of (health.sources ?? [])) {
  if (!ids.has(source.id) || !urls.has(source.url)) errors.push(`public source health contains an unknown source`)
  for (const forbidden of ['snapshotFile', 'previousSnapshotFile', 'approvedHash', 'approvedContentHash', 'approvedAssetHashes', 'observedHash', 'observedContentHash', 'observedAssetHashes', 'previousHash']) if (forbidden in source) errors.push(`public source health ${source.id} exposes ${forbidden}`)
}
const queueIds = new Set()
for (const [index, item] of (queue.items ?? []).entries()) {
  if (queueIds.has(item.id)) errors.push(`review queue item ${item.id} is duplicated`); else queueIds.add(item.id)
  if (item.sourceId && (!ids.has(item.sourceId) || !/^[a-f0-9]{64}$/.test(item.hash ?? '') || !item.snapshotFile || !Array.isArray(item.ledger))) errors.push(`review queue item ${index} has invalid monitored-source provenance`)
}
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1 } else console.log(`Operations valid: ${registry.sources.length} sources, ${state.sources.length} monitor states, ${queue.items.length} review item(s).`)
