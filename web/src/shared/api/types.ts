export type ApiErrorBody = {
  code?: string
  message?: string
  requestId?: string
}

export type ItemsResponse<T> = {
  items: T[]
  nextCursor?: string | null
}

export type TokenResponse = {
  accessToken: string
  tokenType: string
  expiresIn: number
  userId: string
}

export type MeResponse = {
  userId: string
}

export type AgentSummary = {
  id: string
  name: string
  description?: string
  modelId?: string
  enabled?: boolean
}

export type SessionSummary = {
  id: string
  agentId: string
  title: string
  lastPreview?: string
  createdAt?: string
  updatedAt?: string
}

export type TranscriptMessage = {
  id: number | string
  role: 'user' | 'assistant' | 'tool' | string
  content: string
  createdAt?: string
}

export type AttachmentSummary = {
  id: string
  agentId: string
  sessionId: string
  originalName: string
  contentType?: string
  sizeBytes: number
  createdAt?: string
}

/** 前端统一消费的流事件（由 OpenAI 兼容 SSE 映射） */
export type ChatStreamEvent =
  | { type: 'session'; sessionId: string }
  | { type: 'delta'; content: string }
  | { type: 'tool'; name: string; phase: string; callId?: string }
  | { type: 'cancelled' }
  | { type: 'error'; message: string }
  | { type: 'done' }
