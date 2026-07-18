import { Button, Tag, Typography } from 'antd'
import {
  SKILL_CATEGORY_LABEL,
  SKILL_SOURCE_LABEL,
  type SkillCardView,
} from '@/features/skill-store/model/skillPresentation'

type SkillCardProps = {
  skill: SkillCardView
  installDisabled?: boolean
  installLoading?: boolean
  onInstall: (marketId: string) => void
}

export function SkillCard({ skill, installDisabled, installLoading, onInstall }: SkillCardProps) {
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
            background: skill.iconColor,
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            fontWeight: 700,
            fontSize: 15,
            flexShrink: 0,
          }}
        >
          {skill.iconChar}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <Typography.Text strong style={{ fontSize: 15 }}>
              {skill.name}
            </Typography.Text>
            <Tag
              variant="filled"
              color={skill.category === 'business' ? 'cyan' : 'blue'}
              style={{ marginInlineEnd: 0 }}
            >
              {SKILL_CATEGORY_LABEL[skill.category]}
            </Tag>
            <Tag color={skill.source === 'official' ? 'processing' : 'default'} style={{ marginInlineEnd: 0 }}>
              {SKILL_SOURCE_LABEL[skill.source]}
            </Tag>
          </div>
        </div>
      </div>

      <Typography.Paragraph
        type="secondary"
        ellipsis={{ rows: 3 }}
        style={{ marginBottom: 0, fontSize: 13, lineHeight: 1.55, minHeight: 60 }}
      >
        {skill.description}
      </Typography.Paragraph>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 'auto',
          paddingTop: 4,
        }}
      >
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          <span style={{ color: '#fa8c16', marginRight: 6 }}>●</span>
          {skill.usageLabel}
        </Typography.Text>
        {skill.installed ? (
          <Typography.Text type="success" style={{ fontSize: 12 }}>
            已安装
          </Typography.Text>
        ) : (
          <Button
            type="link"
            size="small"
            disabled={installDisabled}
            loading={installLoading}
            onClick={() => onInstall(skill.id)}
            style={{ paddingInline: 0 }}
          >
            安装
          </Button>
        )}
      </div>
    </div>
  )
}
