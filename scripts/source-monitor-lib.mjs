import { createHash } from 'node:crypto'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export const canonicalizeHtml = (html) => html
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
  .replace(/<!--([\s\S]*?)-->/g, ' ')
  .replace(/\s(?:nonce|integrity|data-drupal-selector|data-once)=("[^"]*"|'[^']*')/gi, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;|&#160;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&quot;|&#34;/gi, '"')
  .replace(/&#39;|&apos;/gi, "'")
  .replace(/\s+/g, ' ')
  .trim()

export const fingerprintContent = (content, format = 'html') => createHash('sha256').update(format === 'html' ? canonicalizeHtml(content.toString('utf8')) : content).digest('hex')
export const compositeFingerprint = (content, format = 'html', linkedAssets = []) => createHash('sha256').update([fingerprintContent(content, format), ...linkedAssets.map((asset) => createHash('sha256').update(asset).digest('hex'))].join(':')).digest('hex')
export const extractLinkedAssetUrls = (html, sourceUrl, pattern, limit) => [...html.matchAll(/<img\b[^>]*\bsrc=(?:"([^"]+)"|'([^']+)')[^>]*>/gi)].map((match) => new URL(match[1] ?? match[2], sourceUrl).href).filter((url) => !pattern || url.includes(pattern)).slice(0, limit)
export const timestampSlug = (iso) => iso.replace(/[:.]/g, '-').replace(/Z$/, 'Z')
export const nextCheckAt = (checkedAt, cadenceHours) => new Date(new Date(checkedAt).getTime() + cadenceHours * 3_600_000).toISOString()
export const summarizeChange = (previousText, currentText) => {
  const before = canonicalizeHtml(previousText ?? ''), after = canonicalizeHtml(currentText ?? '')
  if (!before) return 'First observed source snapshot requires review.'
  const beforeWords = new Set(before.split(' ')), afterWords = new Set(after.split(' '))
  const added = [...afterWords].filter((word) => !beforeWords.has(word)).slice(0, 12)
  const removed = [...beforeWords].filter((word) => !afterWords.has(word)).slice(0, 12)
  return `Normalized content changed (${before.length} → ${after.length} characters). Added sample: ${added.join(', ') || 'none'}; removed sample: ${removed.join(', ') || 'none'}. Human rendered-source review required.`
}
export const makeQueueItem = ({ source, hash, previousHash, snapshotFile, previousSnapshotFile, checkedAt, changeSummary }) => ({
  id: `source-change-${source.id}-${hash.slice(0, 12)}`,
  filename: snapshotFile.split('/').at(-1),
  sourceFamily: source.name,
  method: source.format === 'html' ? 'html' : source.format === 'pdf' ? 'pdf-text' : 'image-ocr',
  state: 'Needs review',
  receivedAt: checkedAt,
  hash,
  previousHash: previousHash ?? null,
  snapshotFile,
  previousSnapshotFile: previousSnapshotFile ?? null,
  changeSummary,
  extractedText: changeSummary,
  draft: { sourceId: source.id, sourceName: source.name, sourceUrl: source.url, demo: true },
  ledger: [{ at: checkedAt, actor: 'source-monitor(local)', event: 'Official source change detected', detail: `${source.reviewMethod} No public record was changed.` }]
})
export const atomicWriteJson = async (path, value) => {
  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.tmp`
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
  await rename(temporary, path)
}
