import { useEffect, useState } from 'react'
import type { SourceHealth } from '../types'

let cached: SourceHealth[] | null = null
let pending: Promise<SourceHealth[]> | null = null
const load = () => {
  if (cached) return Promise.resolve(cached)
  pending ??= fetch('/data/source-health.json').then((response) => { if (!response.ok) throw new Error(`Source health returned ${response.status}`); return response.json() as Promise<{ sources?: SourceHealth[] }> }).then((data) => { const sources = Array.isArray(data.sources) ? data.sources : []; cached = sources; return sources }).finally(() => { pending = null })
  return pending
}

const matches = (source: SourceHealth, sourceId: string, sourceUrl?: string) => source.url === sourceUrl || source.id === sourceId
export const useSourceHealth = (sourceId: string, sourceUrl?: string) => {
  const [health, setHealth] = useState<SourceHealth | undefined>(() => cached?.find((source) => matches(source, sourceId, sourceUrl)))
  useEffect(() => { let active = true; load().then((sources) => { if (active) setHealth(sources.find((source) => matches(source, sourceId, sourceUrl))) }).catch(() => { if (active) setHealth(undefined) }); return () => { active = false } }, [sourceId, sourceUrl])
  return health
}

export const useAllSourceHealth = () => {
  const [sources, setSources] = useState<SourceHealth[]>(cached ?? [])
  useEffect(() => { let active = true; load().then((result) => { if (active) setSources(result) }).catch(() => { if (active) setSources([]) }); return () => { active = false } }, [])
  return sources
}
