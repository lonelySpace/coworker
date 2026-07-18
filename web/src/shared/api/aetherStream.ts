import { AETHER_API_ORIGIN, TOKEN_STORAGE_KEY } from '@/shared/config/env'
import type { ChatStreamEvent } from '@/shared/api/types'
import { ApiError } from '@/shared/api/httpClient'

export type StreamHandlers = {
  onEvent: (event: ChatStreamEvent) => void
  signal?: AbortSignal
}

export type ChatStreamBody = {
  message: string
  sessionId?: string
  /** null/省略=全开；[]=本轮禁用；具名列表=白名单 */
  skills?: string[]
  /** key = 已安装 MCP 的 serverKey */
  mcp?: Record<string, unknown>
  /**
   * 本轮可委派的 peer agent id 白名单。
   * 省略=不启用协作；[]=显式禁用；非空=仅这些 id 可 spawn/send。
   */
  subagents?: string[]
  attachments?: string[]
}

type OpenAiChunk = {
  object?: string
  error?: string | { message?: string }
  aether?: {
    session_id?: string
    status?: string
    tool_phase?: string
  }
  choices?: Array<{
    delta?: {
      content?: string
      tool_calls?: Array<{ id?: string; function?: { name?: string } }>
    }
    finish_reason?: string | null
  }>
}

/**
 * 解析 Aether OpenAI 兼容 SSE（BK-06 单轨）。
 * 请求体仍为 Aether `{ message, sessionId, skills, mcp, subagents, attachments }`。
 */
export async function streamAetherChat(
  agentId: string,
  body: ChatStreamBody,
  handlers: StreamHandlers,
): Promise<void> {
  const headers = new Headers({
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
  })
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const path = `/api/agents/${encodeURIComponent(agentId)}/chat/stream`
  const url = `${AETHER_API_ORIGIN}${path}`

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: handlers.signal,
  })

  if (!response.ok) {
    let message = `流式聊天失败 (${response.status})`
    try {
      const err = (await response.json()) as { message?: string }
      if (err.message) message = err.message
    } catch {
      /* ignore */
    }
    throw new ApiError(response.status, message)
  }

  const headerSession = response.headers.get('X-Aether-Session-Id')
  if (headerSession) {
    handlers.onEvent({ type: 'session', sessionId: headerSession })
  }

  if (!response.body) {
    throw new Error('浏览器不支持流式读取')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let lastSessionId = headerSession || ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const chunks = buffer.split(/\r?\n\r?\n/)
    buffer = chunks.pop() || ''

    for (const chunk of chunks) {
      const lines = chunk.split(/\r?\n/)
      let dataLine = ''
      for (const line of lines) {
        if (line.startsWith('data:')) {
          dataLine += line.slice(5).trim()
        }
      }
      if (!dataLine) continue

      if (dataLine === '[DONE]') {
        handlers.onEvent({ type: 'done' })
        return
      }

      let payload: OpenAiChunk
      try {
        payload = JSON.parse(dataLine) as OpenAiChunk
      } catch {
        continue
      }

      if (payload.object === 'error' || payload.error) {
        const message =
          typeof payload.error === 'string'
            ? payload.error
            : payload.error?.message || '流式错误'
        handlers.onEvent({ type: 'error', message })
        return
      }

      const sid = payload.aether?.session_id
      // 后端几乎每个 chunk 都带 session_id，只在变化时上报，避免狂刷 sessions API
      if (sid && sid !== lastSessionId) {
        lastSessionId = sid
        handlers.onEvent({ type: 'session', sessionId: sid })
      }

      if (payload.aether?.status === 'cancelled') {
        handlers.onEvent({ type: 'cancelled' })
        continue
      }

      const choice = payload.choices?.[0]
      const delta = choice?.delta
      if (delta?.content) {
        handlers.onEvent({ type: 'delta', content: delta.content })
        // 让出事件循环，避免同一 read 内多个 delta 被 React 批成一次渲染（无打字机感）
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve())
        })
      }
      if (delta?.tool_calls) {
        const phase = payload.aether?.tool_phase || 'call'
        for (const call of delta.tool_calls) {
          handlers.onEvent({
            type: 'tool',
            name: call.function?.name || 'tool',
            phase,
            callId: call.id,
          })
        }
      }

      if (choice?.finish_reason === 'cancelled') {
        handlers.onEvent({ type: 'cancelled' })
      }
    }
  }

  handlers.onEvent({ type: 'done' })
}
