import { Button, Tag, Typography } from 'antd'
import {
  MCP_KIND_LABEL,
  MCP_SOURCE_LABEL,
  type McpCardView,
} from '@/features/knowledge-mcp/model/mcpPresentation'

type McpCardProps = {
  item: McpCardView
  installDisabled?: boolean
  installLoading?: boolean
  onInstall: (marketId: string) => void
}

export function McpCard({ item, installDisabled, installLoading, onInstall }: McpCardProps) {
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
            background: item.iconColor,
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            fontWeight: 700,
            fontSize: 15,
            flexShrink: 0,
          }}
        >
          {item.iconChar}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <Typography.Text strong style={{ fontSize: 15 }}>
              {item.name}
            </Typography.Text>
            <Tag
              color={item.kind === 'doc' ? 'success' : 'orange'}
              variant="filled"
              style={{ marginInlineEnd: 0 }}
            >
              {MCP_KIND_LABEL[item.kind]}
            </Tag>
            <Tag color="blue" variant="filled" style={{ marginInlineEnd: 0 }}>
              MCP
            </Tag>
            <Tag
              color={item.source === 'official' ? 'processing' : 'default'}
              style={{ marginInlineEnd: 0 }}
            >
              {MCP_SOURCE_LABEL[item.source]}
            </Tag>
          </div>
        </div>
      </div>

      <Typography.Paragraph
        type="secondary"
        ellipsis={{ rows: 3 }}
        style={{ marginBottom: 0, fontSize: 13, lineHeight: 1.55, minHeight: 60 }}
      >
        {item.description}
      </Typography.Paragraph>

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
        <Typography.Text type="secondary" style={{ fontSize: 12 }} ellipsis>
          <span style={{ color: '#fa8c16', marginRight: 6 }}>●</span>
          {item.usageLabel}
          <span style={{ margin: '0 6px', color: '#d0d5dd' }}>·</span>
          <span style={{ color: item.kind === 'system' ? '#13a8a8' : '#1677ff' }}>
            {item.statusLabel}
          </span>
        </Typography.Text>
        {item.installed ? (
          <Typography.Text type="success" style={{ fontSize: 12, flexShrink: 0 }}>
            已安装
          </Typography.Text>
        ) : (
          <Button
            type="link"
            size="small"
            disabled={installDisabled}
            loading={installLoading}
            onClick={() => onInstall(item.id)}
            style={{ paddingInline: 0, flexShrink: 0 }}
          >
            安装
          </Button>
        )}
      </div>
    </div>
  )
}
