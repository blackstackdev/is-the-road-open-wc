import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const root = process.cwd(), dist = join(root, 'dist')
const siteUrl = (process.env.SITE_URL || 'http://127.0.0.1:4174').replace(/\/$/, '')
const shell = await readFile(join(dist, 'index.html'), 'utf8')
const pages = [
  ['/', 'Is The Road Open? — Western Cape', 'Source-linked current and planned Western Cape road notices with local review provenance.'],
  ['/cape-town/road-closures-this-weekend', 'Cape Town road closures this weekend', 'Source-linked Western Cape road notices overlapping the coming weekend.'],
  ['/planned', 'Planned Western Cape road notices', 'Reviewed planned road and transport disruption reports for the Western Cape.'],
  ['/history', 'Road notice history — Western Cape', 'Expired reviewed Western Cape road notices retained with provenance.'],
  ['/sources', 'Official road-notice sources — Western Cape', 'Official source families monitored by Is The Road Open? Western Cape.'],
  ['/methodology', 'How road notices are verified', 'Collection, review, normalization, expiry and provenance methodology.'],
  ['/embed', 'Embed the Western Cape road-status widget', 'Free source-linked Western Cape road-status widget and embed options.'],
  ['/route/mr191', 'MR191 road notices — Western Cape', 'Reviewed MR191 road notices with official-source provenance.'],
  ['/route/mr279', 'MR279 road notices — Western Cape', 'Reviewed MR279 road notices with official-source provenance.'],
  ['/route/dr1487', 'DR1487 road notices — Western Cape', 'Reviewed DR1487 road notices with official-source provenance.'],
  ['/area/cape-town', 'Cape Town road notices', 'Reviewed road and planned transport disruption notices for Cape Town.'],
  ['/area/cape-winelands', 'Cape Winelands road notices', 'Reviewed road notices for the Cape Winelands.'],
  ['/area/garden-route', 'Garden Route road notices', 'Reviewed road notices for the Garden Route.'],
  ['/area/west-coast', 'West Coast road notices', 'Reviewed road notices for the Western Cape West Coast.'],
  ['/area/central-karoo', 'Central Karoo road notices', 'Reviewed road notices for the Central Karoo.']
]

const escapeXml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const replaceMeta = (html, path, title, description) => html
  .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
  .replace(/<meta name="description" content=".*?"\s*\/>/, `<meta name="description" content="${description}" />`)
  .replace(/<meta property="og:title" content=".*?"\s*\/>/, `<meta property="og:title" content="${title}" />`)
  .replace(/<meta property="og:description" content=".*?"\s*\/>/, `<meta property="og:description" content="${description}" />`)
  .replace('</head>', `    <link rel="canonical" href="${siteUrl}${path}" />\n  </head>`)

for (const [path, title, description] of pages) {
  if (path === '/') continue
  const output = join(dist, path.slice(1), 'index.html')
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, replaceMeta(shell, path, title, description), 'utf8')
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(([path]) => `  <url><loc>${escapeXml(`${siteUrl}${path}`)}</loc></url>`).join('\n')}\n</urlset>\n`
await writeFile(join(dist, 'sitemap.xml'), sitemap, 'utf8')
await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /review\n\nSitemap: ${siteUrl}/sitemap.xml\n`, 'utf8')
console.log(`Generated ${pages.length} SEO route entries for ${siteUrl}.`)
