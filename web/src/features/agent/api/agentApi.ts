import { httpClient } from '@/shared/api/httpClient'
import type { AgentSummary, ItemsResponse } from '@/shared/api/types'

export type AgentDetail = {
  id: string
  name: string
  description?: string
  modelId?: string
  workspacePath?: string
  enabled?: boolean
  sysPrompt?: string
  sandboxMode?: string
  sandboxScope?: string
  credentialId?: string
}

export type CreateAgentBody = {
  id: string
  name: string
  description?: string
  workspacePath?: string
  modelId: string
  credentialId?: string
  sysPrompt?: string
  enabled?: boolean
  sandboxMode?: string
  sandboxScope?: string
}

export function fetchAgents() {
  return httpClient<ItemsResponse<AgentSummary>>('/api/agents')
}

export function fetchAgent(agentId: string) {
  return httpClient<AgentDetail>(`/api/agents/${encodeURIComponent(agentId)}`)
}

export function createAgent(body: CreateAgentBody) {
  return httpClient<AgentDetail>('/api/agents', {
    method: 'POST',
    body,
  })
}

export function deleteAgent(agentId: string) {
  return httpClient<void>(`/api/agents/${encodeURIComponent(agentId)}`, {
    method: 'DELETE',
  })
}
