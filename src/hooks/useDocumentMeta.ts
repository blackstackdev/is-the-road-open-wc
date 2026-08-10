import { useEffect } from 'react'

export const useDocumentMeta = (title: string, description: string) => useEffect(() => {
  document.title = title
  const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
  meta?.setAttribute('content', description)
  document.querySelector<HTMLMetaElement>('meta[property="og:title"]')?.setAttribute('content', title)
  document.querySelector<HTMLMetaElement>('meta[property="og:description"]')?.setAttribute('content', description)
  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical) }
  canonical.href = `${window.location.origin}${window.location.pathname}`
}, [title, description])
