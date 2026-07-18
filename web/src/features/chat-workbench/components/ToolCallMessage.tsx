import { CheckCircleOutlined, LoadingOutlined } from '@ant-design/icons'
import { Flex, Spin, Tag, Typography } from 'antd'

export type ToolPayload = {
  phase?: string
  toolName?: string
  toolCallId?: string
  durationMs?: number
  startedAtMs?: number
}

export type ToolMsgLike = {
  key: string
  role: string
  content: string
  loading?: boolean
}

export function parseToolContent(content: string): ToolPayload | null {
  const raw = content?.trim()
  if (!raw) return null

  if (raw.startsWith('{')) {
    try {
      const data = JSON.parse(raw) as ToolPayload
      if (data && (data.toolName || data.phase)) return data
    } catch {
      /* fall through */
    }
  }

  const live = raw.match(/^[▶■]\s*(.+)$/)
  if (live) {
    return {
      phase: raw.startsWith('■') ? 'end' : 'start',
      toolName: live[1].trim(),
    }
  }

  return null
}

export function encodeToolContent(payload: ToolPayload): string {
  return JSON.stringify({
    phase: normalizePhase(payload.phase),
    toolName: payload.toolName || 'tool',
    ...(payload.toolCallId ? { toolCallId: payload.toolCallId } : {}),
    ...(payload.durationMs != null ? { durationMs: payload.durationMs } : {}),
    ...(payload.startedAtMs != null ? { startedAtMs: payload.startedAtMs } : {}),
  })
}

function normalizePhase(phase?: string): 'start' | 'end' {
  const p = (phase || '').toLowerCase()
  if (p === 'end' || p === 'tool_end' || p === 'done') return 'end'
  return 'start'
}

export function isToolEndPhase(phase?: string): boolean {
  return normalizePhase(phase) === 'end'
}

export function formatToolDuration(ms?: number): string | null {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return null
  if (ms < 1000) return `${Math.round(ms)}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

/** Upsert a tool event: same toolCallId refreshes status in place; tracks duration. */
export function upsertToolMessage(
  messages: ToolMsgLike[],
  tool: { name: string; phase: string; toolCallId?: string },
): ToolMsgLike[] {
  const nextPhase = normalizePhase(tool.phase)
  const now = Date.now()

  let idx = -1
  if (tool.toolCallId) {
    idx = messages.findIndex((m) => {
      if (m.role !== 'tool') return false
      const p = parseToolContent(m.content)
      return Boolean(p?.toolCallId && p.toolCallId === tool.toolCallId)
    })
  } else {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const m = messages[i]
      if (m.role !== 'tool') continue
      const p = parseToolContent(m.content)
      if (p?.toolName === tool.name && !isToolEndPhase(p.phase)) {
        idx = i
        break
      }
    }
  }

  if (idx >= 0) {
    const next = messages.slice()
    const prev = parseToolContent(next[idx].content)
    const startedAtMs = prev?.startedAtMs
    const durationMs =
      nextPhase === 'end' && startedAtMs != null ? Math.max(0, now - startedAtMs) : prev?.durationMs
    next[idx] = {
      ...next[idx],
      content: encodeToolContent({
        phase: nextPhase,
        toolName: tool.name || prev?.toolName || 'tool',
        toolCallId: tool.toolCallId || prev?.toolCallId,
        startedAtMs,
        durationMs,
      }),
    }
    return next
  }

  return [
    ...messages,
    {
      key: `t-${tool.toolCallId || tool.name}-${now}`,
      role: 'tool',
      content: encodeToolContent({
        phase: nextPhase,
        toolName: tool.name,
        toolCallId: tool.toolCallId,
        startedAtMs: nextPhase === 'start' ? now : undefined,
        durationMs: nextPhase === 'end' ? 0 : undefined,
      }),
    },
  ]
}

/** Collapse transcript tool start/end pairs with the same toolCallId into one bubble. */
export function coalesceToolMessages(messages: ToolMsgLike[]): ToolMsgLike[] {
  const out: ToolMsgLike[] = []
  const indexByKey = new Map<string, number>()

  for (const m of messages) {
    if (m.role !== 'tool') {
      out.push(m)
      continue
    }
    const p = parseToolContent(m.content)
    if (!p) {
      out.push(m)
      continue
    }
    const key = p.toolCallId || `name:${p.toolName || 'tool'}`
    const existing = indexByKey.get(key)
    if (existing == null) {
      indexByKey.set(key, out.length)
      out.push(m)
      continue
    }
    const prev = parseToolContent(out[existing].content)
    const ended = isToolEndPhase(p.phase) || isToolEndPhase(prev?.phase)
    out[existing] = {
      ...out[existing],
      content: encodeToolContent({
        phase: ended ? 'end' : 'start',
        toolName: p.toolName || prev?.toolName || 'tool',
        toolCallId: p.toolCallId || prev?.toolCallId,
        startedAtMs: prev?.startedAtMs ?? p.startedAtMs,
        durationMs: p.durationMs ?? prev?.durationMs,
      }),
    }
  }
  return out
}

/**
 * Display order: tools that arrived before an assistant reply render under that reply
 * (answer first, tool card as footnote).
 */
export function placeToolsAfterAssistant(messages: ToolMsgLike[]): ToolMsgLike[] {
  const out: ToolMsgLike[] = []
  let pendingTools: ToolMsgLike[] = []

  for (const m of messages) {
    if (m.role === 'tool') {
      pendingTools.push(m)
      continue
    }
    if (m.role === 'assistant') {
      out.push(m)
      out.push(...pendingTools)
      pendingTools = []
      continue
    }
    out.push(...pendingTools)
    pendingTools = []
    out.push(m)
  }
  out.push(...pendingTools)
  return out
}

/** Mark all running tool messages as ended (stop / stream done). */
export function finalizeRunningTools(messages: ToolMsgLike[]): ToolMsgLike[] {
  const now = Date.now()
  return messages.map((m) => {
    if (m.role !== 'tool') return m
    const prev = parseToolContent(m.content)
    if (!prev || isToolEndPhase(prev.phase)) return m
    const durationMs =
      prev.startedAtMs != null ? Math.max(0, now - prev.startedAtMs) : prev.durationMs
    return {
      ...m,
      content: encodeToolContent({
        ...prev,
        phase: 'end',
        durationMs,
      }),
    }
  })
}

type Props = {
  content: string
}

/** Renders transcript/stream tool events without dumping raw JSON. */
export function ToolCallMessage({ content }: Props) {
  const parsed = parseToolContent(content)
  if (!parsed) {
    return (
      <Typography.Paragraph
        style={{ margin: '4px 0 0', fontSize: 13, whiteSpace: 'pre-wrap' }}
        code
      >
        {content}
      </Typography.Paragraph>
    )
  }

  const running = !isToolEndPhase(parsed.phase)
  const name = parsed.toolName || 'tool'
  const duration = formatToolDuration(parsed.durationMs)

  return (
    <Flex
      align="center"
      gap={8}
      wrap={false}
      style={{
        minWidth: 0,
        ...(running
          ? {
              background:
                'linear-gradient(90deg, transparent 0%, rgba(59,111,245,0.08) 50%, transparent 100%)',
              backgroundSize: '200% 100%',
              animation: 'aether-tool-shimmer 1.4s linear infinite',
              borderRadius: 6,
              padding: '2px 4px',
            }
          : undefined),
      }}
    >
      <style>{`@keyframes aether-tool-shimmer{0%{background-position:100% 0}100%{background-position:-100% 0}}`}</style>
      {running ? (
        <Spin indicator={<LoadingOutlined style={{ fontSize: 14 }} spin />} size="small" />
      ) : (
        <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 14, flexShrink: 0 }} />
      )}
      <Tag
        variant="filled"
        color={running ? 'processing' : 'success'}
        style={{ marginInlineEnd: 0, flexShrink: 0 }}
      >
        {running ? '调用中' : '完成'}
      </Tag>
      <Typography.Text
        strong
        ellipsis
        style={{
          fontSize: 13,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          minWidth: 0,
          flexShrink: 1,
        }}
      >
        {name}
      </Typography.Text>
      {!running && duration ? (
        <Typography.Text type="secondary" style={{ fontSize: 12, flexShrink: 0 }}>
          {duration}
        </Typography.Text>
      ) : null}
      {parsed.toolCallId ? (
        <Typography.Text
          type="secondary"
          ellipsis
          copyable={{ text: parsed.toolCallId }}
          style={{ fontSize: 11, minWidth: 0, maxWidth: 180, flexShrink: 1 }}
        >
          {parsed.toolCallId}
        </Typography.Text>
      ) : null}
    </Flex>
  )
}
