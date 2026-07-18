import { ArrowLeftOutlined, SearchOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App, Button, Empty, Input, Select, Segmented, Spin, Typography } from 'antd'
import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAgents } from '@/features/agent'
import {
  fetchInstalledMcp,
  fetchMarketMcp,
  installMarketMcp,
} from '@/features/knowledge-mcp/api/mcpApi'
import { McpCard } from '@/features/knowledge-mcp/components/McpCard'
import {
  MCP_KIND_LABEL,
  toMcpCardView,
  type McpKind,
  type McpSource,
} from '@/features/knowledge-mcp/model/mcpPresentation'

type KindFilter = 'all' | McpKind
type SourceFilter = 'all' | McpSource

export function KnowledgeBasePanel() {
  const navigate = useNavigate()
  const { agentId } = useAgents()
  const queryClient = useQueryClient()
  const { message } = App.useApp()
  const [keyword, setKeyword] = useState('')
  const [kind, setKind] = useState<KindFilter>('all')
  const [source, setSource] = useState<SourceFilter>('all')
  const [secondary, setSecondary] = useState<string>('all')

  const marketQuery = useQuery({
    queryKey: ['market-mcp'],
    queryFn: fetchMarketMcp,
  })

  const installedQuery = useQuery({
    queryKey: ['mcp-installed', agentId],
    queryFn: () => fetchInstalledMcp(agentId),
    enabled: Boolean(agentId),
  })

  const installMutation = useMutation({
    mutationFn: (marketId: string) => installMarketMcp(agentId, marketId),
    onSuccess: () => {
      message.success('已安装到当前 Agent')
      void queryClient.invalidateQueries({ queryKey: ['mcp-installed', agentId] })
    },
    onError: (err: Error) => message.error(err.message || '安装失败'),
  })

  const installedIds = useMemo(
    () => new Set((installedQuery.data?.items ?? []).map((i) => i.marketId)),
    [installedQuery.data],
  )

  const allCards = useMemo(
    () => (marketQuery.data?.items ?? []).map((item) => toMcpCardView(item, installedIds)),
    [marketQuery.data, installedIds],
  )

  const secondaryOptions = useMemo(() => {
    const set = new Set(allCards.map((c) => c.secondaryCategory))
    return [
      { value: 'all', label: '全部二级分类' },
      ...[...set].map((v) => ({ value: v, label: v })),
    ]
  }, [allCards])

  const counts = useMemo(() => {
    const doc = allCards.filter((c) => c.kind === 'doc').length
    const system = allCards.filter((c) => c.kind === 'system').length
    return { all: allCards.length, doc, system }
  }, [allCards])

  const cards = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return allCards.filter((item) => {
      if (kind !== 'all' && item.kind !== kind) return false
      if (source !== 'all' && item.source !== source) return false
      if (secondary !== 'all' && item.secondaryCategory !== secondary) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.mcpIdDisplay.toLowerCase().includes(q) ||
        item.serverKey.toLowerCase().includes(q) ||
        item.secondaryCategory.toLowerCase().includes(q)
      )
    })
  }, [allCards, keyword, kind, source, secondary])

  return (
    <div style={{ padding: '16px 28px 32px', maxWidth: 1280, margin: '0 auto' }}>
      <Button
        type="link"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/workbench')}
        style={{ paddingInline: 0, marginBottom: 8 }}
      >
        返回对话
      </Button>

      <Typography.Title level={3} style={{ margin: '0 0 8px', fontSize: 22 }}>
        知识库
      </Typography.Title>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 20, maxWidth: 860 }}>
        文档知识库用于按需检索制度与手册；系统数据库用于跨系统查询业务数据。二者均通过 MCP
        挂载到对话中使用。
      </Typography.Paragraph>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <KindTab active={kind === 'all'} onClick={() => setKind('all')}>
            全部 {counts.all}
          </KindTab>
          <KindTab active={kind === 'doc'} onClick={() => setKind('doc')}>
            {MCP_KIND_LABEL.doc} {counts.doc}
          </KindTab>
          <KindTab active={kind === 'system'} onClick={() => setKind('system')}>
            {MCP_KIND_LABEL.system} {counts.system}
          </KindTab>
        </div>

        <Select
          value={secondary}
          onChange={setSecondary}
          options={secondaryOptions}
          style={{ width: 160 }}
        />

        <Input
          allowClear
          prefix={<SearchOutlined style={{ color: '#98a2b3' }} />}
          placeholder="搜索名称、MCP、数据域、标签..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          style={{ width: 280, marginLeft: 'auto' }}
        />

        <Segmented
          value={source}
          onChange={(v) => setSource(v as SourceFilter)}
          options={[
            { label: '全部归属', value: 'all' },
            { label: '官方', value: 'official' },
            { label: '部门', value: 'dept' },
          ]}
        />
      </div>

      {marketQuery.isLoading ? (
        <div style={{ padding: 48, textAlign: 'center' }}>
          <Spin />
        </div>
      ) : cards.length === 0 ? (
        <Empty description={marketQuery.isError ? '加载失败，请稍后重试' : '暂无匹配知识库'} />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 16,
          }}
        >
          {cards.map((item) => (
            <McpCard
              key={item.id}
              item={item}
              installDisabled={!agentId}
              installLoading={installMutation.isPending && installMutation.variables === item.id}
              onInstall={(id) => installMutation.mutate(id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function KindTab({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        border: active ? '1px solid #1677ff' : '1px solid #e5e7eb',
        background: active ? '#1677ff' : '#fff',
        color: active ? '#fff' : '#344054',
        borderRadius: 8,
        padding: '6px 14px',
        fontSize: 13,
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  )
}
