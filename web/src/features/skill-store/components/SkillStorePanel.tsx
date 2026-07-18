import { SearchOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App, Empty, Input, Segmented, Spin, Typography } from 'antd'
import { useMemo, useState, type ReactNode } from 'react'
import { useAgents } from '@/features/agent'
import {
  fetchInstalledMarketSkills,
  fetchMarketSkills,
  installMarketSkill,
} from '@/features/skill-store/api/skillApi'
import { SkillCard } from '@/features/skill-store/components/SkillCard'
import {
  SKILL_CATEGORY_LABEL,
  toSkillCardView,
  type SkillCategory,
  type SkillSource,
} from '@/features/skill-store/model/skillPresentation'

type CategoryFilter = 'all' | SkillCategory
type SourceFilter = 'all' | SkillSource

export function SkillStorePanel() {
  const { agentId } = useAgents()
  const queryClient = useQueryClient()
  const { message } = App.useApp()
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [source, setSource] = useState<SourceFilter>('all')

  const marketQuery = useQuery({
    queryKey: ['market-skills'],
    queryFn: fetchMarketSkills,
  })

  const installedQuery = useQuery({
    queryKey: ['skills-installed', agentId],
    queryFn: () => fetchInstalledMarketSkills(agentId),
    enabled: Boolean(agentId),
  })

  const installMutation = useMutation({
    mutationFn: (marketId: string) => installMarketSkill(agentId, marketId),
    onSuccess: () => {
      message.success('已安装到当前 Agent')
      void queryClient.invalidateQueries({ queryKey: ['skills-installed', agentId] })
    },
    onError: (err: Error) => message.error(err.message || '安装失败'),
  })

  const installedIds = useMemo(
    () => new Set((installedQuery.data?.items ?? []).map((i) => i.marketId)),
    [installedQuery.data],
  )

  const cards = useMemo(() => {
    const list = (marketQuery.data?.items ?? []).map((item) => toSkillCardView(item, installedIds))
    const q = keyword.trim().toLowerCase()
    return list.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (source !== 'all' && item.source !== source) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      )
    })
  }, [marketQuery.data, installedIds, keyword, category, source])

  const titleLabel =
    category === 'all' ? `全部技能 ${cards.length}` : `${SKILL_CATEGORY_LABEL[category]} ${cards.length}`

  return (
    <div style={{ padding: '20px 28px 32px', maxWidth: 1280, margin: '0 auto' }}>
      <Input
        size="large"
        allowClear
        prefix={<SearchOutlined style={{ color: '#98a2b3' }} />}
        placeholder="搜索技能..."
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        style={{
          borderRadius: 10,
          marginBottom: 16,
          background: '#fff',
        }}
      />

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <FilterChip active={category === 'all'} onClick={() => setCategory('all')}>
            全部
          </FilterChip>
          <FilterChip
            active={category === 'office'}
            onClick={() => setCategory('office')}
            dot="#1677ff"
          >
            通用办公技能
          </FilterChip>
          <FilterChip
            active={category === 'business'}
            onClick={() => setCategory('business')}
            dot="#13a8a8"
          >
            业务技能
          </FilterChip>
        </div>
        <Segmented
          value={source}
          onChange={(v) => setSource(v as SourceFilter)}
          options={[
            { label: '全部', value: 'all' },
            { label: '官方', value: 'official' },
            { label: '创客', value: 'maker' },
          ]}
        />
      </div>

      <Typography.Text strong style={{ fontSize: 15, display: 'block', marginBottom: 14 }}>
        {titleLabel}
      </Typography.Text>

      {marketQuery.isLoading ? (
        <div style={{ padding: 48, textAlign: 'center' }}>
          <Spin />
        </div>
      ) : cards.length === 0 ? (
        <Empty description={marketQuery.isError ? '加载失败，请稍后重试' : '暂无匹配技能'} />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 16,
          }}
        >
          {cards.map((skill) => (
            <SkillCard
              key={skill.id}
              skill={skill}
              installDisabled={!agentId}
              installLoading={installMutation.isPending && installMutation.variables === skill.id}
              onInstall={(id) => installMutation.mutate(id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  children,
  dot,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
  dot?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        border: active ? '1px solid #1677ff' : '1px solid #e5e7eb',
        background: active ? '#1677ff' : '#fff',
        color: active ? '#fff' : '#344054',
        borderRadius: 999,
        padding: '6px 14px',
        fontSize: 13,
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
      }}
    >
      {dot ? (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: active ? '#fff' : dot,
          }}
        />
      ) : null}
      {children}
    </button>
  )
}
