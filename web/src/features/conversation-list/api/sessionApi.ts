import { httpClient } from '@/shared/api/httpClient'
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
