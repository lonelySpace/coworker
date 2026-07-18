import { httpClient } from '@/shared/api/httpClient'
import type { ItemsResponse } from '@/shared/api/types'

export type MarketMcp = {
  id: string
  name: string
  description?: string
  version?: string
  serverKey?: string
  config?: Record<string, unknown>
}

export type InstalledMcp = {
  marketId: string
  serverKey: string
  version?: string
  installedAt?: string
  config?: Record<string, unknown>
  updateAvailable?: boolean
  name?: string
}

export function fetchMarketMcp() {
  return httpClient<ItemsResponse<MarketMcp>>('/api/market/mcp')
}

export function installMarketMcp(agentId: string, marketId: string) {
  return httpClient(
    `/api/agents/${encodeURIComponent(agentId)}/market/mcp/${encodeURIComponent(marketId)}/install`,
    { method: 'POST' },
  )
}

/** 对齐 ChatDtos.McpServerRequest */
export type McpServerRequest = {
  transport?: string
  command?: string
  args?: string[]
  env?: Record<string, string>
  url?: string
  headers?: Record<string, string>
  queryParams?: Record<string, string>
  enableTools?: string[]
  name?: string
}

export function fetchInstalledMcp(agentId: string) {
  return httpClient<ItemsResponse<InstalledMcp>>(
    `/api/agents/${encodeURIComponent(agentId)}/mcp/installed`,
  )
}

function asString(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v : undefined
}

function asStringMap(v: unknown): Record<string, string> | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined
  const out: Record<string, string> = {}
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (typeof val === 'string') out[k] = val
  }
  return Object.keys(out).length > 0 ? out : undefined
}

function asStringList(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined
  const list = v.filter((x): x is string => typeof x === 'string')
  return list.length > 0 ? list : undefined
}

/** 将已安装 MCP 转成 chat/stream 的 mcp map（key = serverKey） */
export function buildMcpChatPayload(
  selectedServerKeys: string[],
  installed: InstalledMcp[],
): Record<string, McpServerRequest> | undefined {
  if (selectedServerKeys.length === 0) return undefined
  const byKey = new Map(installed.map((m) => [m.serverKey, m]))
  const mcp: Record<string, McpServerRequest> = {}
  for (const key of selectedServerKeys) {
    const rec = byKey.get(key)
    if (!rec) continue
    const cfg = rec.config ?? {}
    mcp[key] = {
      transport: asString(cfg.transport),
      url: asString(cfg.url),
      command: asString(cfg.command),
      args: asStringList(cfg.args),
      env: asStringMap(cfg.env),
      headers: asStringMap(cfg.headers),
      queryParams: asStringMap(cfg.queryParams),
      enableTools: asStringList(cfg.enableTools),
      name: asString(cfg.name) || rec.serverKey,
    }
  }
  return Object.keys(mcp).length > 0 ? mcp : undefined
}
