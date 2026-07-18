import { httpClient } from '@/shared/api/httpClient'
import type { ItemsResponse } from '@/shared/api/types'

/** 当前 Agent 可委派的 peer agent id 列表 */
export function fetchPeerAgents(agentId: string) {
  return httpClient<ItemsResponse<string>>(
    `/api/agents/${encodeURIComponent(agentId)}/peers`,
  )
}
