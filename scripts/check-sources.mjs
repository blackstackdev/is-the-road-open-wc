import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, extname, join, relative } from 'node:path'
import { atomicWriteJson, compositeFingerprint, extractLinkedAssetUrls, fingerprintContent, makeQueueItem, nextCheckAt, summarizeChange, timestampSlug } from './source-monitor-lib.mjs'

const root = process.cwd(), args = new Set(process.argv.slice(2)), offline = args.has('--offline'), force = offline || args.has('--force')
const registry = JSON.parse(await readFile(join(root, 'data/source-registry.json'), 'utf8'))
const readJson = async (path, fallback) => { try { return JSON.parse(await readFile(path, 'utf8')) } catch (error) { if (error?.code === 'ENOENT') return fallback; throw error } }
const statePath = join(root, 'data/source-monitor/state.json'), queuePath = join(root, 'data/review-queue.json')
const state = await readJson(statePath, { schemaVersion: 1, generatedAt: null, sources: [] })
const queue = await readJson(queuePath, { schemaVersion: 1, generatedAt: null, items: [] })
const stateById = new Map(state.sources.map((source) => [source.id, source])), checkedAt = new Date().toISOString(), results = []

for (const source of registry.sources) {
  const previous = stateById.get(source.id) ?? { id: source.id, name: source.name, url: source.url, mode: source.mode, cadenceHours: source.cadenceHours }
  const due = force || !previous.nextCheckAt || Date.parse(previous.nextCheckAt) <= Date.parse(checkedAt)
  if (!due) { results.push(previous); continue }

  if (offline && source.mode === 'availability-only') {
    results.push({ ...previous, id: source.id, name: source.name, url: source.url, mode: source.mode, cadenceHours: source.cadenceHours, status: previous.status ?? 'not-checked', checkMode: 'offline-baseline', message: 'Offline run skipped this availability-only source.', nextCheckAt: previous.nextCheckAt ?? null })
    continue
  }

  try {
    const baselineBuffer = source.baselineFile ? await readFile(join(root, source.baselineFile)) : null
    const baselineAssetBuffers = await Promise.all((source.baselineAssets ?? []).map((path) => readFile(join(root, path))))
    const baselineHash = baselineBuffer ? compositeFingerprint(baselineBuffer, source.format, baselineAssetBuffers) : null
    const hashVersion = source.hashVersion ?? 1, versionMatches = previous.hashVersion === hashVersion
    const approvedHash = versionMatches ? (previous.approvedHash ?? baselineHash) : baselineHash
    const approvedContentHash = versionMatches ? (previous.approvedContentHash ?? (baselineBuffer ? fingerprintContent(baselineBuffer, source.format) : null)) : (baselineBuffer ? fingerprintContent(baselineBuffer, source.format) : null)
    const approvedAssetHashes = versionMatches ? (previous.approvedAssetHashes ?? baselineAssetBuffers.map((asset) => fingerprintContent(asset, 'binary'))) : baselineAssetBuffers.map((asset) => fingerprintContent(asset, 'binary'))
    let buffer, linkedAssetBuffers = [], linkedAssetUrls = [], responseStatus = null, contentType = source.format
    if (offline) { buffer = baselineBuffer; linkedAssetBuffers = baselineAssetBuffers }
    else {
      const response = await fetch(source.url, { headers: { 'User-Agent': 'IsTheRoadOpenWC-local-monitor/0.1 (local evidence review)', Accept: 'text/html,application/pdf,image/*;q=0.9,*/*;q=0.5' }, signal: AbortSignal.timeout(20_000), redirect: 'follow' })
      responseStatus = response.status
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      buffer = Buffer.from(await response.arrayBuffer())
      contentType = response.headers.get('content-type') ?? source.format
      if (source.linkedAssetPattern) {
        linkedAssetUrls = extractLinkedAssetUrls(buffer.toString('utf8'), source.url, source.linkedAssetPattern, source.linkedAssetLimit)
        if (linkedAssetUrls.length !== source.linkedAssetLimit) throw new Error(`Expected ${source.linkedAssetLimit} linked official assets, found ${linkedAssetUrls.length}`)
        linkedAssetBuffers = await Promise.all(linkedAssetUrls.map(async (url) => { const assetResponse = await fetch(url, { headers: { 'User-Agent': 'IsTheRoadOpenWC-local-monitor/0.1 (local evidence review)' }, signal: AbortSignal.timeout(20_000) }); if (!assetResponse.ok) throw new Error(`Linked asset ${url} returned HTTP ${assetResponse.status}`); return Buffer.from(await assetResponse.arrayBuffer()) }))
      }
    }
    if (!buffer) throw new Error('No baseline file is configured for this offline check')

    if (source.mode === 'availability-only') {
      results.push({ ...previous, id: source.id, name: source.name, url: source.url, mode: source.mode, cadenceHours: source.cadenceHours, status: 'available', reviewRequired: false, checkMode: 'network', lastCheckedAt: checkedAt, lastSuccessfulAt: checkedAt, nextCheckAt: nextCheckAt(checkedAt, source.cadenceHours), responseStatus, message: 'Source reachable. Its interactive/general surface still requires manual discovery and review.' })
      continue
    }

    const observedContentHash = fingerprintContent(buffer, source.format), observedAssetHashes = linkedAssetBuffers.map((asset) => fingerprintContent(asset, 'binary'))
    const observedHash = compositeFingerprint(buffer, source.format, linkedAssetBuffers), reviewRequired = !approvedHash || observedHash !== approvedHash
    const extension = extname(new URL(source.url).pathname) || (source.format === 'html' ? '.html' : source.format === 'pdf' ? '.pdf' : '.bin')
    let snapshotFile = previous.snapshotFile
    if (!snapshotFile || observedHash !== previous.observedHash || previous.checkMode !== 'network') {
      const absoluteSnapshot = join(root, 'data/source-monitor/snapshots', source.id, `${timestampSlug(checkedAt)}${extension}`)
      await mkdir(dirname(absoluteSnapshot), { recursive: true }); await writeFile(absoluteSnapshot, buffer)
      for (const [index, asset] of linkedAssetBuffers.entries()) {
        const sourceExtension = linkedAssetUrls[index] ? extname(new URL(linkedAssetUrls[index]).pathname) : extname(source.baselineAssets?.[index] ?? '')
        await writeFile(join(dirname(absoluteSnapshot), `${timestampSlug(checkedAt)}-asset-${index + 1}${sourceExtension || '.bin'}`), asset)
      }
      snapshotFile = relative(root, absoluteSnapshot).replaceAll('\\', '/')
    }
    const previousSnapshotFile = previous.snapshotFile ?? source.baselineFile ?? null
    let previousText = ''
    if (previousSnapshotFile) { try { previousText = await readFile(join(root, previousSnapshotFile), 'utf8') } catch { previousText = '' } }
    const changedAssetCount = observedAssetHashes.filter((hash, index) => hash !== approvedAssetHashes[index]).length
    const changeSummary = reviewRequired ? `${summarizeChange(previousText, buffer.toString('utf8'))}${source.linkedAssetPattern ? ` ${changedAssetCount} of ${observedAssetHashes.length} linked image asset(s) changed.` : ''}` : `Normalized source content${source.linkedAssetPattern ? ` and ${observedAssetHashes.length} linked image assets` : ''} match the reviewed baseline.`
    if (reviewRequired && !queue.items.some((item) => item.sourceId === source.id && item.hash === observedHash)) {
      const item = makeQueueItem({ source, hash: observedHash, previousHash: approvedHash, snapshotFile, previousSnapshotFile, checkedAt, changeSummary })
      item.sourceId = source.id
      queue.items.unshift(item)
    }
    results.push({ id: source.id, name: source.name, url: source.url, mode: source.mode, cadenceHours: source.cadenceHours, hashVersion, status: reviewRequired ? 'changed' : 'fresh', reviewRequired, checkMode: offline ? 'offline-baseline' : 'network', approvedHash, approvedContentHash, approvedAssetHashes, observedHash, observedContentHash, observedAssetHashes, previousHash: previous.observedHash ?? approvedHash, lastCheckedAt: checkedAt, lastSuccessfulAt: checkedAt, lastContentChangeAt: reviewRequired ? (previous.lastContentChangeAt ?? checkedAt) : previous.lastContentChangeAt ?? null, nextCheckAt: nextCheckAt(checkedAt, source.cadenceHours), snapshotFile, previousSnapshotFile, linkedAssetCount: linkedAssetBuffers.length, responseStatus, contentType, message: reviewRequired ? 'Official source content or linked evidence changed. Review queue approval is required; no road record was published.' : offline ? 'Offline retained HTML/image baseline verification passed.' : `Official source content${linkedAssetBuffers.length ? ` and ${linkedAssetBuffers.length} linked images match` : ' matches'} the reviewed baseline.` })
  } catch (error) {
    results.push({ ...previous, id: source.id, name: source.name, url: source.url, mode: source.mode, cadenceHours: source.cadenceHours, status: 'error', reviewRequired: previous.reviewRequired ?? false, checkMode: offline ? 'offline-baseline' : 'network', lastCheckedAt: checkedAt, nextCheckAt: nextCheckAt(checkedAt, Math.min(source.cadenceHours, 24)), message: `Source check failed: ${error instanceof Error ? error.message : String(error)}` })
  }
}

const nextState = { schemaVersion: 1, generatedAt: checkedAt, runMode: offline ? 'offline-baseline' : 'network', sources: results }
const health = { schemaVersion: 1, generatedAt: checkedAt, policy: registry.policy, sources: results.map(({ snapshotFile: _snapshotFile, previousSnapshotFile: _previousSnapshotFile, approvedHash: _approvedHash, approvedContentHash: _approvedContentHash, approvedAssetHashes: _approvedAssetHashes, observedHash: _observedHash, observedContentHash: _observedContentHash, observedAssetHashes: _observedAssetHashes, previousHash: _previousHash, ...source }) => source) }
queue.generatedAt = checkedAt
await atomicWriteJson(statePath, nextState)
await atomicWriteJson(queuePath, queue)
await atomicWriteJson(join(root, 'public/data/source-health.json'), health)
await atomicWriteJson(join(root, 'public/data/review-queue.json'), queue)

const counts = results.reduce((result, source) => ({ ...result, [source.status]: (result[source.status] ?? 0) + 1 }), {})
console.log(`Source check complete (${offline ? 'offline baseline' : 'network'}): ${JSON.stringify(counts)}. Review queue: ${queue.items.filter((item) => item.state === 'Needs review').length} item(s).`)
