import { DeleteOutlined, MessageOutlined } from '@ant-design/icons'
import { Button, Popconfirm, Tag, Typography } from 'antd'
import type { AgentSummary } from '@/shared/api/types'

const ICON_COLORS = ['#3b6ff5', '#7c5cfc', '#13a8a8', '#52c41a', '#eb2f96', '#fa8c16', '#1677ff']

function hash(input: string): number {
  let h = 0
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0
  }
  return h
}

type EmployeeCardProps = {
  agent: AgentSummary
  onOpenWorkbench: (agentId: string) => void
  onDelete: (agentId: string) => void
  deleteLoading?: boolean
}

export function EmployeeCard({
  agent,
  onOpenWorkbench,
  onDelete,
  deleteLoading,
}: EmployeeCardProps) {
  const name = agent.name?.trim() || agent.id
  const enabled = agent.enabled !== false
  const iconColor = ICON_COLORS[hash(agent.id) % ICON_COLORS.length]

  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #eef0f4',
        borderRadius: 12,
        padding: '16px 16px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        minHeight: 168,
        boxShadow: '0 1px 2px rgba(16, 24, 40, 0.04)',
      }}
    >
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: iconColor,
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            fontWeight: 700,
            fontSize: 15,
            flexShrink: 0,
          }}
        >
          {name.charAt(0) || '员'}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <Typography.Text strong style={{ fontSize: 15 }}>
              {name}
            </Typography.Text>
            <Tag variant="filled" color={enabled ? 'success' : 'default'} style={{ marginInlineEnd: 0 }}>
              {enabled ? '启用' : '停用'}
            </Tag>
          </div>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {agent.id}
          </Typography.Text>
        </div>
      </div>

      <Typography.Paragraph
        type="secondary"
        ellipsis={{ rows: 2 }}
        style={{ marginBottom: 0, fontSize: 13, lineHeight: 1.55, minHeight: 40 }}
      >
        {agent.description?.trim() || '暂无描述'}
      </Typography.Paragraph>

      <Typography.Text
        type="secondary"
        ellipsis
        style={{
          fontSize: 12,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        }}
      >
        {agent.modelId || '未指定模型'}
      </Typography.Text>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 'auto',
          paddingTop: 4,
          gap: 8,
        }}
      >
        <Button
          type="link"
          size="small"
          icon={<MessageOutlined />}
          onClick={() => onOpenWorkbench(agent.id)}
          style={{ paddingInline: 0 }}
        >
          进入对话
        </Button>
        <Popconfirm
          title="删除该员工？"
          description="将删除 Agent 配置，工作区文件不会自动清理。"
          okType="danger"
          onConfirm={() => onDelete(agent.id)}
        >
          <Button
            type="text"
            size="small"
            danger
            icon={<DeleteOutlined />}
            loading={deleteLoading}
          />
        </Popconfirm>
      </div>
    </div>
  )
}
