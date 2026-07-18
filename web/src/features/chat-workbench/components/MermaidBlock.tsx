import { useEffect, useId, useRef, useState } from 'react'
import { SafeCodeBlock } from '@/features/chat-workbench/components/SafeCodeBlock'

type MermaidBlockProps = {
  source: string
}

type MermaidApi = {
  initialize: (config: Record<string, unknown>) => void
  render: (id: string, text: string) => Promise<{ svg: string }>
}

let mermaidSingleton: Promise<MermaidApi> | null = null

function loadMermaid() {
  if (!mermaidSingleton) {
    mermaidSingleton = import('mermaid').then((mod) => {
      const api = mod.default as MermaidApi
      api.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'neutral',
        fontFamily: 'inherit',
      })
      return api
    })
  }
  return mermaidSingleton
}

/** Mermaid 图：渲染失败时回退为源码，不抛到外层 */
export function MermaidBlock({ source }: MermaidBlockProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const reactId = useId().replace(/:/g, '')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const text = source.trim()
    if (!text) return

    let cancelled = false
    const host = hostRef.current

    void (async () => {
      try {
        const mermaid = await loadMermaid()
        const id = `coworker-mmd-${reactId}-${Math.random().toString(36).slice(2, 8)}`
        const { svg } = await mermaid.render(id, text)
        if (cancelled || !hostRef.current) return
        hostRef.current.innerHTML = svg
        setError(null)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Mermaid 渲染失败')
        if (hostRef.current) hostRef.current.innerHTML = ''
      }
    })()

    return () => {
      cancelled = true
      if (host) host.innerHTML = ''
    }
  }, [source, reactId])

  if (error) {
    return (
      <div style={{ margin: '8px 0' }}>
        <div style={{ color: '#cf1322', fontSize: 12, marginBottom: 6 }}>图表渲染失败，显示源码</div>
        <SafeCodeBlock lang="markdown" code={source} headerLabel="mermaid" />
      </div>
    )
  }

  return (
    <div
      ref={hostRef}
      className="coworker-mermaid"
      style={{
        margin: '8px 0',
        padding: 12,
        background: '#fafbfc',
        borderRadius: 8,
        overflowX: 'auto',
        textAlign: 'center',
        minHeight: 24,
      }}
    />
  )
}
