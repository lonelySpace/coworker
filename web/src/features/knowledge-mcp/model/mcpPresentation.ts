import type { MarketMcp } from '@/features/knowledge-mcp/api/mcpApi'

export type McpKind = 'doc' | 'system'
export type McpSource = 'official' | 'dept'

export type McpCardView = {
  id: string
  name: string
  description: string
  version?: string
  serverKey: string
  kind: McpKind
  source: McpSource
  ownerLine: string
  mcpIdDisplay: string
  highlights: string[]
  usageLabel: string
  statusLabel: string
  iconChar: string
  iconColor: string
  installed: boolean
  secondaryCategory: string
}

const ICON_COLORS = ['#3b6ff5', '#13a8a8', '#52c41a', '#fa8c16', '#eb2f96', '#722ed1', '#1677ff']

function hash(input: string): number {
  let h = 0
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0
  }
  return h
}

function inferKind(name: string, description: string, serverKey: string): McpKind {
  const text = `${name} ${description} ${serverKey}`.toLowerCase()
  if (/系统|库表|database|db\.|sys\.|数据源|指标/.test(text)) return 'system'
  return 'doc'
}

function inferSource(id: string, name: string, description: string): McpSource {
  const text = `${id} ${name} ${description}`.toLowerCase()
  if (/部门|dept|事业部/.test(text)) return 'dept'
  return 'official'
}

function ownerLine(source: McpSource, name: string): string {
  if (source === 'dept') return `业务部门 · ${name}`
  return '平台官方 · 官方'
}

function usageLabelFromId(id: string): string {
  const n = hash(id) % 100
  if (n > 70) return `调用 ${(n / 50).toFixed(1)}w`
  if (n > 30) return `调用 ${n * 100}`
  return `调用 ${12 + (n % 40)}`
}

function highlightsFromDescription(description: string): string[] {
  const parts = description
    .split(/[。；;\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
  return parts.slice(0, 3)
}

function secondaryCategory(kind: McpKind, name: string): string {
  if (kind === 'system') {
    if (/贷|风控|审批/.test(name)) return '信贷数据'
    return '系统数据'
  }
  if (/人事|制度|HR/i.test(name)) return '制度规范'
  if (/租|产品/.test(name)) return '产品手册'
  return '文档资料'
}

export function toMcpCardView(item: MarketMcp, installedIds: Set<string>): McpCardView {
  const name = item.name?.trim() || item.id
  const description = item.description?.trim() || '暂无描述'
  const serverKey = item.serverKey?.trim() || item.id
  const kind = inferKind(name, description, serverKey)
  const source = inferSource(item.id, name, description)
  const mcpIdDisplay =
    serverKey.includes('.') || serverKey.startsWith('mcp')
      ? serverKey
      : `mcp.kb.${kind === 'doc' ? 'doc' : 'sys'}.${serverKey.replace(/\s+/g, '_').toLowerCase()}`

  return {
    id: item.id,
    name,
    description,
    version: item.version,
    serverKey,
    kind,
    source,
    ownerLine: ownerLine(source, name),
    mcpIdDisplay,
    highlights: highlightsFromDescription(description),
    usageLabel: usageLabelFromId(item.id),
    statusLabel: kind === 'system' ? '可查系统数据' : '员工可调用',
    iconChar: name.charAt(0) || '库',
    iconColor: ICON_COLORS[hash(item.id) % ICON_COLORS.length],
    installed: installedIds.has(item.id),
    secondaryCategory: secondaryCategory(kind, name),
  }
}

export const MCP_KIND_LABEL: Record<McpKind, string> = {
  doc: '文档知识库',
  system: '系统数据库',
}

export const MCP_SOURCE_LABEL: Record<McpSource, string> = {
  official: '官方',
  dept: '部门',
}
