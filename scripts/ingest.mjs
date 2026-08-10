import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'

const root = process.cwd()
const inbox = join(root, 'data', 'ingest', 'inbox')
const queuePath = join(root, 'data', 'review-queue.json')
const allowed = new Set(['.html', '.htm', '.pdf', '.png', '.jpg', '.jpeg', '.webp', '.txt'])
const stripHtml = (value) => value.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const detect = (text) => ({ route: text.toUpperCase().match(/\b(?:N|R|M)\d{1,3}\b/)?.[0] ?? '', status: /reopen|open to traffic/i.test(text) ? 'Open' : /partial|lane closure|single lane/i.test(text) ? 'Partial' : /planned|scheduled/i.test(text) ? 'Planned' : /closed|closure/i.test(text) ? 'Closed' : '' })

await mkdir(inbox, { recursive: true })
let queue = { schemaVersion: 1, items: [] }
try { queue = JSON.parse(await readFile(queuePath, 'utf8')) } catch (error) { if (error.code !== 'ENOENT') throw error }
const existingHashes = new Set(queue.items.map((item) => item.hash))
const files = (await readdir(inbox)).filter((name) => allowed.has(extname(name).toLowerCase()))
let added = 0

for (const filename of files) {
  const path = join(inbox, filename), bytes = await readFile(path), hash = createHash('sha256').update(bytes).digest('hex')
  if (existingHashes.has(hash)) continue
  const extension = extname(filename).toLowerCase(), isHtml = extension === '.html' || extension === '.htm', isText = isHtml || extension === '.txt'
  const extractedText = isText ? (isHtml ? stripHtml(bytes.toString('utf8')) : bytes.toString('utf8')) : 'Binary source retained. Run a trusted local PDF-text or OCR tool, attach its output, and compare it with the rendered source during review.'
  const method = isHtml ? 'html' : extension === '.pdf' ? 'pdf-text' : ['.png', '.jpg', '.jpeg', '.webp'].includes(extension) ? 'image-ocr' : 'manual'
  const detected = detect(extractedText), now = new Date().toISOString(), fileStat = await stat(path)
  queue.items.push({ id: randomUUID(), filename, sourceFamily: 'Unassigned local import', method, state: 'Needs review', receivedAt: now, hash, bytes: fileStat.size, evidencePath: relative(root, path).replaceAll('\\', '/'), extractedText: extractedText.slice(0, 20_000), draft: { route: detected.route, status: detected.status || undefined, confidence: 'Unreviewed', lifecycle: 'demo', demo: true }, ledger: [{ at: now, actor: 'ingestion(local)', event: 'Imported', detail: 'Original retained in the local inbox and fingerprinted.' }, { at: now, actor: `parser(${method})`, event: isText ? 'Text extracted' : 'Awaiting extraction', detail: 'Extraction remains unpublished until human confirmation.' }] })
  existingHashes.add(hash); added += 1
}

queue.generatedAt = new Date().toISOString()
const temp = `${queuePath}.tmp`
await writeFile(temp, `${JSON.stringify(queue, null, 2)}\n`, 'utf8')
await rename(temp, queuePath)
console.log(`Ingestion complete: ${added} added, ${files.length - added} already queued. Nothing was published.`)
