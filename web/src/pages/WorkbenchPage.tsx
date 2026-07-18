import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAgents } from '@/features/agent'
import { ChatPanel, coalesceToolMessages, useChatStream } from '@/features/chat-workbench'
import { splitUserMessageContent } from '@/features/chat-workbench/model/messageAttachments'
import { createSession, fetchMessages } from '@/features/conversation-list'
import { WorkbenchShell } from '@/features/workbench-shell'

export function WorkbenchPage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { agentId } = useAgents()
  /** 仅在用户主动切换/新建会话时用服务端历史覆盖本地消息 */
  const shouldHydrateRef = useRef(Boolean(sessionId))

  const messagesQuery = useQuery({
    queryKey: ['messages', agentId, sessionId],
    queryFn: () => fetchMessages(agentId, sessionId!),
    enabled: Boolean(agentId && sessionId),
  })

  const handleSessionId = useCallback(
    (id: string) => {
      shouldHydrateRef.current = false
      if (id !== sessionId) {
        navigate(`/workbench/${id}`, { replace: true })
      }
    },
    [sessionId, navigate],
  )

  const { messages, setMessages, send, stop, streaming } = useChatStream({
    agentId,
    sessionId,
    onSessionId: handleSessionId,
    onFinished: (sid) => {
      void queryClient.invalidateQueries({ queryKey: ['sessions', agentId] })
      const target = sid || sessionId
      if (target) {
        void queryClient.invalidateQueries({ queryKey: ['messages', agentId, target] })
      }
    },
  })

  const ensureSession = useCallback(async () => {
    if (sessionId) return sessionId
    shouldHydrateRef.current = false
    const created = await createSession(agentId)
    navigate(`/workbench/${created.id}`, { replace: true })
    await queryClient.invalidateQueries({ queryKey: ['sessions', agentId] })
    return created.id
  }, [sessionId, agentId, navigate, queryClient])

  useEffect(() => {
    if (streaming) return
    if (!sessionId) {
      setMessages((prev) => (prev.length === 0 ? prev : []))
      return
    }
    if (!messagesQuery.isSuccess || !messagesQuery.data) return

    setMessages((prev) => {
      if (!shouldHydrateRef.current && prev.length > 0) {
        return prev
      }
      shouldHydrateRef.current = false
      const mapped = messagesQuery.data.items.map((m) => {
        const role =
          m.role === 'user'
            ? ('user' as const)
            : m.role === 'tool'
              ? ('tool' as const)
              : m.role === 'system'
                ? ('system' as const)
                : ('assistant' as const)
        if (role === 'user') {
          const { text, attachments } = splitUserMessageContent(m.content || '')
          return {
            key: String(m.id),
            role,
            content: text,
            attachments: attachments.length > 0 ? attachments : undefined,
          }
        }
        return {
          key: String(m.id),
          role,
          content: m.content,
        }
      })
      return coalesceToolMessages(mapped) as typeof mapped
    })
  }, [sessionId, messagesQuery.data, messagesQuery.isSuccess, streaming, setMessages])

  return (
    <WorkbenchShell
      onBeforeNewChat={() => {
        shouldHydrateRef.current = true
        setMessages([])
      }}
      onBeforeSelectSession={() => {
        shouldHydrateRef.current = true
      }}
      onAfterResetSession={(sid) => {
        if (sid === sessionId) setMessages([])
      }}
      onAfterDeleteSession={(sid) => {
        if (sid === sessionId) setMessages([])
      }}
    >
      <ChatPanel
        agentId={agentId}
        sessionId={sessionId}
        messages={messages}
        streaming={streaming}
        onSend={send}
        onStop={stop}
        onEnsureSession={ensureSession}
      />
    </WorkbenchShell>
  )
}
