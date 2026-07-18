import { BookOutlined, ShopOutlined } from '@ant-design/icons'
import { Conversations } from '@ant-design/x'
import { Flex, Typography, theme } from 'antd'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { SessionSummary } from '@/shared/api/types'

export type ResourceKey = 'mcp' | 'skills'

type ConversationPanelProps = {
  sessions: SessionSummary[]
  activeSessionId?: string
  activeResource?: ResourceKey | null
  loading?: boolean
  onNewChat: () => void
  onSelect: (sessionId: string) => void
  onResetSession: (sessionId: string) => void
  onDeleteSession: (sessionId: string) => void
}

export function ConversationPanel({
  sessions,
  activeSessionId,
  activeResource = null,
  loading,
  onNewChat,
  onSelect,
  onResetSession,
  onDeleteSession,
}: ConversationPanelProps) {
  const navigate = useNavigate()
  const { token } = theme.useToken()

  const items = sessions.map((s) => ({
    key: s.id,
    label: s.title || '未命名会话',
    description: s.lastPreview,
  }))

  return (
    <Flex vertical style={{ height: '100%' }} gap={8}>
      <Typography.Text
        type="secondary"
        style={{ paddingInline: 8, fontSize: 12, letterSpacing: 0.2 }}
      >
        最近会话
      </Typography.Text>

      <Conversations
        style={{ flex: 1, overflow: 'auto', paddingInline: 4, minHeight: 0 }}
        items={items}
        activeKey={activeResource ? undefined : activeSessionId}
        onActiveChange={(key) => onSelect(String(key))}
        creation={{
          onClick: onNewChat,
          label: '新建对话',
          style: {
            width: '100%',
            borderRadius: 10,
            marginBottom: 4,
          },
        }}
        menu={(conversation) => ({
          items: [
            { key: 'reset', label: '清空对话' },
            { key: 'delete', label: '删除会话', danger: true },
          ],
          onClick: ({ key }) => {
            const id = String(conversation.key)
            if (key === 'reset') onResetSession(id)
            if (key === 'delete') onDeleteSession(id)
          },
        })}
      />

      {loading ? (
        <Typography.Text type="secondary" style={{ paddingInline: 8 }}>
          加载会话中…
        </Typography.Text>
      ) : null}
      {!loading && sessions.length === 0 ? (
        <Typography.Text type="secondary" style={{ paddingInline: 12, fontSize: 12 }}>
          还没有会话，点上方开始新对话
        </Typography.Text>
      ) : null}

      <div style={{ borderTop: `1px solid ${token.colorBorderSecondary}`, paddingTop: 12 }}>
        <Typography.Text type="secondary" style={{ paddingInline: 8, fontSize: 12 }}>
          资源
        </Typography.Text>
        <Flex vertical gap={8} style={{ marginTop: 8, paddingInline: 4 }}>
          <ResourceCard
            icon={<BookOutlined />}
            title="知识库"
            desc="文档 · 贷前贷中贷后库"
            active={activeResource === 'mcp'}
            onClick={() => navigate('/mcp')}
          />
          <ResourceCard
            icon={<ShopOutlined />}
            title="技能商店"
            desc="通用办公 / 业务技能"
            active={activeResource === 'skills'}
            onClick={() => navigate('/skills')}
          />
        </Flex>
      </div>
    </Flex>
  )
}

function ResourceCard({
  icon,
  title,
  desc,
  active,
  onClick,
}: {
  icon: ReactNode
  title: string
  desc: string
  active?: boolean
  onClick: () => void
}) {
  const { token } = theme.useToken()
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'flex',
        gap: 10,
        alignItems: 'flex-start',
        width: '100%',
        textAlign: 'left',
        border: active ? `1px solid ${token.colorPrimary}` : `1px solid ${token.colorBorderSecondary}`,
        background: active ? '#eef4ff' : '#f7f8fb',
        borderRadius: 12,
        padding: '10px 12px',
        cursor: 'pointer',
        boxShadow: active ? '0 0 0 1px rgba(22, 119, 255, 0.08)' : 'none',
      }}
    >
      <span style={{ marginTop: 2, color: active ? token.colorPrimary : token.colorTextSecondary }}>
        {icon}
      </span>
      <span>
        <div style={{ fontWeight: 600, color: active ? token.colorPrimary : token.colorText }}>
          {title}
        </div>
        <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 2 }}>{desc}</div>
      </span>
    </button>
  )
}
