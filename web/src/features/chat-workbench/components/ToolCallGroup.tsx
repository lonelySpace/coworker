import { CheckCircleOutlined, DownOutlined, LoadingOutlined } from '@ant-design/icons'
import { Flex, Spin, Typography } from 'antd'
import { useMemo, useState } from 'react'
import {
  ToolCallMessage,
  formatToolDuration,
  isToolEndPhase,
  parseToolContent,
  type ToolMsgLike,
} from '@/features/chat-workbench/components/ToolCallMessage'

export type DisplayItem =
  | { type: 'message'; message: ToolMsgLike }
  | { type: 'toolGroup'; messages: ToolMsgLike[]; key: string }

/** Merge adjacent role=tool messages into one foldable group for compact chat layout. */
export function groupAdjacentToolMessages(messages: ToolMsgLike[]): DisplayItem[] {
  const items: DisplayItem[] = []
  let buf: ToolMsgLike[] = []

  const flush = () => {
    if (buf.length === 0) return
    items.push({
      type: 'toolGroup',
      messages: buf,
      key: `tools-${buf[0].key}-${buf.length}`,
    })
    buf = []
  }

  for (const m of messages) {
    if (m.role === 'tool') {
      buf.push(m)
      continue
    }
    flush()
    items.push({ type: 'message', message: m })
  }
  flush()
  return items
}

type Props = {
  messages: ToolMsgLike[]
}

function summarize(messages: ToolMsgLike[]) {
  const parsed = messages.map((m) => parseToolContent(m.content))
  const runningIdx = parsed.findIndex((p) => p && !isToolEndPhase(p.phase))
  const n = messages.length
  const firstName = parsed.find((p) => p?.toolName)?.toolName || parsed[0]?.toolName || 'tool'
  const runningName = runningIdx >= 0 ? parsed[runningIdx]?.toolName || firstName : firstName

  if (runningIdx >= 0) {
    const runningCount = parsed.filter((p) => p && !isToolEndPhase(p.phase)).length
    if (n === 1 || runningCount === 1) {
      return { running: true as const, label: `调用中：${runningName}` }
    }
    return { running: true as const, label: `${runningCount} 个工具调用中` }
  }

  const duration = formatToolDuration(parsed[0]?.durationMs)
  if (n === 1) {
    return {
      running: false as const,
      label: duration ? `完成 · ${firstName} · ${duration}` : `完成 · ${firstName}`,
    }
  }
  return {
    running: false as const,
    label: `完成 · ${firstName} 等 ${n} 个`,
  }
}

/** Compact foldable panel for one or more consecutive tool-call bubbles. */
export function ToolCallGroup({ messages }: Props) {
  const [open, setOpen] = useState(false)
  const summary = useMemo(() => summarize(messages), [messages])

  return (
    <div
      style={{
        alignSelf: 'flex-start',
        maxWidth: '96%',
        minWidth: 0,
        background: '#f0f5f2',
        border: '1px solid #eef0f4',
        borderRadius: 8,
        padding: '4px 8px',
      }}
    >
      <Flex
        align="center"
        gap={8}
        wrap={false}
        role="button"
        tabIndex={0}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setOpen((v) => !v)
          }
        }}
        style={{
          cursor: 'pointer',
          minWidth: 0,
          userSelect: 'none',
          ...(summary.running
            ? {
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(59,111,245,0.08) 50%, transparent 100%)',
                backgroundSize: '200% 100%',
                animation: 'aether-tool-shimmer 1.4s linear infinite',
                borderRadius: 6,
                padding: '2px 4px',
              }
            : { padding: '2px 0' }),
        }}
      >
        <style>{`@keyframes aether-tool-shimmer{0%{background-position:100% 0}100%{background-position:-100% 0}}`}</style>
        <DownOutlined
          style={{
            fontSize: 10,
            color: '#8c8c8c',
            flexShrink: 0,
            transform: open ? 'rotate(0deg)' : 'rotate(-90deg)',
            transition: 'transform 0.15s ease',
          }}
        />
        {summary.running ? (
          <Spin indicator={<LoadingOutlined style={{ fontSize: 13 }} spin />} size="small" />
        ) : (
          <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 13, flexShrink: 0 }} />
        )}
        <Typography.Text
          ellipsis
          style={{ fontSize: 13, minWidth: 0, flex: 1, color: 'rgba(0,0,0,0.75)' }}
        >
          {summary.label}
        </Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: 11, flexShrink: 0 }}>
          {open ? '收起' : '展开'}
        </Typography.Text>
      </Flex>
      {open ? (
        <Flex vertical gap={4} style={{ marginTop: 6, paddingLeft: 4 }}>
          {messages.map((m) => (
            <ToolCallMessage key={m.key} content={m.content} />
          ))}
        </Flex>
      ) : null}
    </div>
  )
}
