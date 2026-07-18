import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import {
  finalizeRunningTools,
  upsertToolMessage,
} from '@/features/chat-workbench/components/ToolCallMessage'
import type { MessageAttachment } from '@/features/chat-workbench/model/messageAttachments'
import { cancelChat } from '@/features/conversation-list'
import { streamAetherChat } from '@/shared/api/aetherStream'

export type UiMessage = {
  key: string
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string
  loading?: boolean
  /** 用户消息附件（展示用；请求体只传 id） */
  attachments?: MessageAttachment[]
}

export type SendOptions = {
  skills?: string[]
  /** key = 已安装 MCP 的 serverKey */
  mcp?: Record<string, unknown>
  /** 本轮 peer agent id 白名单 */
  subagents?: string[]
  /** 本轮附件元数据；stream 只提交 id */
  attachments?: MessageAttachment[]
  /** 刚创建会话时路由可能尚未更新，允许显式传入 */
  sessionId?: string
}

type UseChatStreamOptions = {
  agentId: string
  sessionId?: string
  onSessionId?: (sessionId: string) => void
  onFinished?: (sessionId?: string) => void
}

export function useChatStream({ agentId, sessionId, onSessionId, onFinished }: UseChatStreamOptions) {
  const [messages, setMessages] = useState<UiMessage[]>([])
  const [streaming, setStreaming] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const sessionRef = useRef(sessionId)
  sessionRef.current = sessionId
  const onSessionIdRef = useRef(onSessionId)
  onSessionIdRef.current = onSessionId
  const onFinishedRef = useRef(onFinished)
  onFinishedRef.current = onFinished

  const stop = useCallback(async () => {
    const sid = sessionRef.current
    if (agentId && sid) {
      try {
        await cancelChat(agentId, sid)
      } catch {
        /* ignore cancel errors */
      }
    }
    abortRef.current?.abort()
    abortRef.current = null
    setStreaming(false)
    setMessages((prev) =>
      finalizeRunningTools(
        prev.map((m) =>
          m.loading
            ? {
                ...m,
                loading: false,
                content: m.content || '（已停止）',
              }
            : m,
        ),
      ) as UiMessage[],
    )
  }, [agentId])

  const send = useCallback(
    async (text: string, options: SendOptions = {}) => {
      const content = text.trim()
      if (!content || !agentId || streaming) return

      const { skills, mcp, subagents, attachments, sessionId: overrideSessionId } = options
      if (overrideSessionId) {
        sessionRef.current = overrideSessionId
      }
      const userKey = `user-${Date.now()}`
      const assistantKey = `assistant-${Date.now()}`
      const attachmentIds = attachments?.map((a) => a.id).filter(Boolean) ?? []
      setMessages((prev) => [
        ...prev,
        {
          key: userKey,
          role: 'user',
          content,
          attachments: attachments && attachments.length > 0 ? attachments : undefined,
        },
        { key: assistantKey, role: 'assistant', content: '', loading: true },
      ])
      setStreaming(true)

      const controller = new AbortController()
      abortRef.current = controller

      try {
        await streamAetherChat(
          agentId,
          {
            message: content,
            sessionId: sessionRef.current || undefined,
            skills: skills && skills.length > 0 ? skills : undefined,
            mcp: mcp && Object.keys(mcp).length > 0 ? mcp : undefined,
            subagents: subagents && subagents.length > 0 ? subagents : undefined,
            attachments: attachmentIds.length > 0 ? attachmentIds : undefined,
          },
          {
            signal: controller.signal,
            onEvent: (event) => {
              if (event.type === 'session') {
                if (sessionRef.current !== event.sessionId) {
                  sessionRef.current = event.sessionId
                  onSessionIdRef.current?.(event.sessionId)
                }
                return
              }
              if (event.type === 'delta') {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.key === assistantKey
                      ? { ...m, content: m.content + event.content, loading: true }
                      : m,
                  ),
                )
                return
              }
              if (event.type === 'tool') {
                setMessages(
                  (prev) =>
                    upsertToolMessage(prev, {
                      name: event.name,
                      phase: event.phase,
                      toolCallId: event.callId,
                    }) as UiMessage[],
                )
                return
              }
              if (event.type === 'error') {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.key === assistantKey
                      ? { ...m, loading: false, content: m.content || event.message }
                      : m,
                  ),
                )
              }
              if (event.type === 'done' || event.type === 'cancelled') {
                setMessages((prev) =>
                  finalizeRunningTools(
                    prev.map((m) =>
                      m.key === assistantKey ? { ...m, loading: false } : m,
                    ),
                  ) as UiMessage[],
                )
              }
            },
          },
        )
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          return
        }
        const message = err instanceof Error ? err.message : String(err)
        setMessages((prev) =>
          prev.map((m) =>
            m.key === assistantKey ? { ...m, loading: false, content: m.content || message } : m,
          ),
        )
      } finally {
        abortRef.current = null
        setStreaming(false)
        setMessages((prev) =>
          finalizeRunningTools(
            prev.map((m) => (m.key === assistantKey ? { ...m, loading: false } : m)),
          ) as UiMessage[],
        )
        onFinishedRef.current?.(sessionRef.current)
      }
    },
    [agentId, streaming],
  )

  return {
    messages,
    setMessages: setMessages as Dispatch<SetStateAction<UiMessage[]>>,
    send,
    stop,
    streaming,
  }
}
