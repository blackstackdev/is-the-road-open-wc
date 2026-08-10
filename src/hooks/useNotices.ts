import { useCallback, useEffect, useState } from 'react'
import { getDemoNotices } from '../data/notices'
import type { RoadNotice } from '../types'

export const useNotices = () => {
  const [request, setRequest] = useState(0)
  const [state, setState] = useState<{ phase: 'loading' | 'ready' | 'error'; notices: RoadNotice[]; message?: string }>({ phase: 'loading', notices: [] })
  useEffect(() => {
    const controller = new AbortController()
    fetch('/data/reviewed-notices.json', { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error(`Dataset returned ${response.status}`); return response.json() as Promise<{ notices: RoadNotice[] }> })
      .then((data) => setState({ phase: 'ready', notices: data.notices.length ? data.notices : getDemoNotices() }))
      .catch((error: unknown) => { if (!controller.signal.aborted) setState({ phase: 'error', notices: [], message: error instanceof Error ? error.message : 'Dataset could not be loaded' }) })
    return () => controller.abort()
  }, [request])
  const retry = useCallback(() => { setState({ phase: 'loading', notices: [] }); setRequest((value) => value + 1) }, [])
  return { ...state, retry }
}
