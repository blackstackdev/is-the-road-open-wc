import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { atomicWriteJson, nextCheckAt } from './source-monitor-lib.mjs'

const root = process.cwd(), args = process.argv.slice(2)
const value = (name) => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : undefined }
const sourceId = value('--source'), hash = value('--hash'), note = value('--note')
if (!sourceId || !hash || !note || note.trim().length < 10) throw new Error('Usage: npm run sources:acknowledge -- --source <id> --hash <observed-hash> --note "what was reviewed"')
const statePath = join(root, 'data/source-monitor/state.json'), queuePath = join(root, 'data/review-queue.json')
const state = JSON.parse(await readFile(statePath, 'utf8')), queue = JSON.parse(await readFile(queuePath, 'utf8'))
const source = state.sources.find((item) => item.id === sourceId)
if (!source) throw new Error(`Unknown monitored source: ${sourceId}`)
if (source.observedHash !== hash) throw new Error(`Hash does not match the latest observed snapshot for ${sourceId}`)
const acknowledgedAt = new Date().toISOString()
source.approvedHash = hash; source.approvedContentHash = source.observedContentHash; source.approvedAssetHashes = source.observedAssetHashes ?? []; source.reviewRequired = false; source.status = 'fresh'; source.lastContentChangeAt = acknowledgedAt; source.nextCheckAt = nextCheckAt(acknowledgedAt, source.cadenceHours); source.message = 'Latest observed source snapshot was acknowledged after human review. This did not publish road records.'
const item = queue.items.find((entry) => entry.sourceId === sourceId && entry.hash === hash)
if (item) { item.state = 'Ready'; item.ledger.push({ at: acknowledgedAt, actor: 'local-reviewer', event: 'Source snapshot acknowledged', detail: `${note.trim()} Monitoring baseline updated; public road records were not changed.` }) }
state.generatedAt = acknowledgedAt; queue.generatedAt = acknowledgedAt
const registry = JSON.parse(await readFile(join(root, 'data/source-registry.json'), 'utf8'))
const health = { schemaVersion: 1, generatedAt: acknowledgedAt, policy: registry.policy, sources: state.sources.map(({ snapshotFile: _snapshotFile, previousSnapshotFile: _previousSnapshotFile, approvedHash: _approvedHash, approvedContentHash: _approvedContentHash, approvedAssetHashes: _approvedAssetHashes, observedHash: _observedHash, observedContentHash: _observedContentHash, observedAssetHashes: _observedAssetHashes, previousHash: _previousHash, ...entry }) => entry) }
await atomicWriteJson(statePath, state); await atomicWriteJson(queuePath, queue); await atomicWriteJson(join(root, 'public/data/source-health.json'), health); await atomicWriteJson(join(root, 'public/data/review-queue.json'), queue)
console.log(`Acknowledged ${sourceId} at ${hash.slice(0, 12)} after review. No road notice was published.`)
