import { Empty, Typography } from 'antd'

export function ProjectsPage() {
  return (
    <div style={{ padding: 48 }}>
      <Typography.Title level={3}>智能项目管理</Typography.Title>
      <Empty description="占位页：后端暂无项目域 API，后续接入" />
    </div>
  )
}
