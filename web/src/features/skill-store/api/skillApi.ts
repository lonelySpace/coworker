import { httpClient } from '@/shared/api/httpClient'
import type { ItemsResponse } from '@/shared/api/types'

export type AgentSkill = {
  name: string
  description?: string
}

export type MarketSkill = {
  id: string
  name: string
  description?: string
  version?: string
  skillName?: string
}

export type InstalledSkill = {
  marketId: string
  skillName?: string
  version?: string
}

export function fetchAgentSkills(agentId: string) {
  return httpClient<ItemsResponse<AgentSkill>>(
    `/api/agents/${encodeURIComponent(agentId)}/skills`,
  )
}

export function fetchMarketSkills() {
  return httpClient<ItemsResponse<MarketSkill>>('/api/market/skills')
}

export function fetchInstalledMarketSkills(agentId: string) {
  return httpClient<ItemsResponse<InstalledSkill>>(
    `/api/agents/${encodeURIComponent(agentId)}/market/skills/installed`,
  )
}

export function installMarketSkill(agentId: string, marketId: string) {
  return httpClient(
    `/api/agents/${encodeURIComponent(agentId)}/market/skills/${encodeURIComponent(marketId)}/install`,
    { method: 'POST' },
  )
}
