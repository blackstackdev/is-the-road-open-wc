import { Check, Clipboard, Code2 } from 'lucide-react'
import { useState } from 'react'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

export const EmbedPage = () => {
  useDocumentMeta('Free road-status widget — Is The Road Open?', 'Embed the source-linked Western Cape road-status list with a backlink to its provenance.')
  const [copied, setCopied] = useState(false)
  const embedCode = `<iframe src="${window.location.origin}/widget?area=Cape%20Town" title="Western Cape road status" width="100%" height="360" loading="lazy" style="border:1px solid #cfd3d8"></iframe>`
  const copy = async () => { await navigator.clipboard.writeText(embedCode); setCopied(true); window.setTimeout(() => setCopied(false), 1800) }
  return <main id="main" className="embed-page"><div className="intro"><h1>Embed the road-status widget</h1><p>The widget is free to embed. It preserves reviewed/demo labels, source identity and the safety disclaimer.</p></div><div className="embed-grid"><section><h2><Code2 aria-hidden="true" />Embed code</h2><pre><code>{embedCode}</code></pre><button className="button primary" onClick={copy}>{copied ? <Check /> : <Clipboard />}{copied ? 'Copied' : 'Copy embed code'}</button><h3>Options</h3><dl className="option-list"><div><dt>area</dt><dd>Filter by an area name or area fragment.</dd></div><div><dt>route</dt><dd>Filter by an exact route identifier, for example MR191.</dd></div><div><dt>limit</dt><dd>Show 1–10 rows. Default: 4.</dd></div></dl></section><section><h2>Live local preview</h2><iframe className="widget-preview" src="/widget?area=Cape%20Town&limit=4" title="Road-status widget preview" /></section></div></main>
}
