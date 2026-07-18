import { ApiError, httpClient } from '@/shared/api/httpClient'
import { AETHER_API_ORIGIN, TOKEN_STORAGE_KEY } from '@/shared/config/env'
import type {
  AttachmentSummary,
  ItemsResponse,
  SessionSummary,
  TranscriptMessage,
} from '@/shared/api/types'

export function fetchSessions(agentId: string) {
  return httpClient<ItemsResponse<SessionSummary>>(
    `/api/agents/${encodeURIComponent(agentId)}/sessions`,
  )
}

export function createSession(agentId: string, title?: string) {
  return httpClient<SessionSummary>(`/api/agents/${encodeURIComponent(agentId)}/sessions`, {
    method: 'POST',
    body: title ? { title } : {},
  })
}

export function fetchMessages(agentId: string, sessionId: string) {
  return httpClient<ItemsResponse<TranscriptMessage>>(
    `/api/agents/${encodeURIComponent(agentId)}/sessions/${encodeURIComponent(sessionId)}/messages`,
  )
}

export function cancelChat(agentId: string, sessionId: string) {
  return httpClient<{ status: string; sessionId: string }>(
    `/api/agents/${encodeURIComponent(agentId)}/chat/cancel`,
    {
      method: 'POST',
      body: { sessionId },
    },
  )
}

export function resetSession(agentId: string, sessionId: string) {
  return httpClient<void>(
    `/api/agents/${encodeURIComponent(agentId)}/sessions/${encodeURIComponent(sessionId)}/reset`,
    { method: 'POST' },
  )
}

export function deleteSession(agentId: string, sessionId: string) {
  return httpClient<void>(
    `/api/agents/${encodeURIComponent(agentId)}/sessions/${encodeURIComponent(sessionId)}`,
    { method: 'DELETE' },
  )
}

export function uploadAttachment(agentId: string, sessionId: string, file: File) {
  const form = new FormData()
  form.append('file', file)
  return httpClient<AttachmentSummary>(
    `/api/agents/${encodeURIComponent(agentId)}/sessions/${encodeURIComponent(sessionId)}/attachments`,
    {
      method: 'POST',
      body: form,
    },
  )
}

/** 拉取附件原始字节（预览/下载）；需 Bearer，不能直接用 img src。 */
export async function fetchAttachmentContent(
  agentId: string,
  sessionId: string,
  attachmentId: string,
): Promise<Blob> {
  const path = `/api/agents/${encodeURIComponent(agentId)}/sessions/${encodeURIComponent(sessionId)}/attachments/${encodeURIComponent(attachmentId)}/content`
  const headers = new Headers({ Accept: '*/*' })
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  const response = await fetch(`${AETHER_API_ORIGIN}${path}`, { headers })
  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login')
      }
    }
    throw new ApiError(response.status, `附件加载失败 (${response.status})`)
  }
  return response.blob()
}
