import { UserOutlined } from '@ant-design/icons'
import { Avatar, Button, Flex, Layout, Menu, Select, Space, Typography } from 'antd'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/features/auth'
import { useAgents } from '@/features/agent'

const { Header, Content } = Layout

export function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { userId, logout } = useAuth()
  const { agents, agentId, setAgentId } = useAgents()

  const selected = location.pathname.startsWith('/employees')
    ? 'employees'
    : location.pathname.startsWith('/projects')
      ? 'projects'
      : location.pathname.startsWith('/workbench') ||
          location.pathname.startsWith('/skills') ||
          location.pathname.startsWith('/mcp') ||
          location.pathname === '/'
        ? 'workbench'
        : ''

  return (
    <Layout style={{ minHeight: '100vh', background: '#f5f7fb' }}>
      <Header
        style={{
          background: '#fff',
          borderBottom: '1px solid #eef0f4',
          paddingInline: 20,
          display: 'flex',
          alignItems: 'center',
          gap: 24,
          height: 56,
          lineHeight: '56px',
        }}
      >
        <Flex align="center" gap={10} style={{ minWidth: 180 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: 'linear-gradient(135deg,#4f8cff,#7a5cff)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            AI
          </div>
          <Typography.Text strong>AI 智能平台</Typography.Text>
        </Flex>

        <Menu
          mode="horizontal"
          selectedKeys={[selected]}
          style={{ flex: 1, minWidth: 0, border: 'none', background: 'transparent' }}
          items={[
            { key: 'workbench', label: <Link to="/workbench">AI 工作台</Link> },
            { key: 'employees', label: <Link to="/employees">数字员工管理中心</Link> },
            { key: 'projects', label: <Link to="/projects">智能项目管理</Link> },
          ]}
        />

        <Space size={12}>
          <Select
            size="small"
            style={{ width: 180 }}
            placeholder="选择 Agent"
            value={agentId || undefined}
            options={agents.map((a) => ({ value: a.id, label: a.name || a.id }))}
            onChange={(value) => {
              setAgentId(value)
              navigate('/workbench')
            }}
          />
          <Flex align="center" gap={8}>
            <Avatar size={28} icon={<UserOutlined />} style={{ background: '#e8eefc', color: '#3b6ff5' }} />
            <Typography.Text>{userId}</Typography.Text>
            <Button
              type="link"
              size="small"
              onClick={() => {
                logout()
                // 清空 location.state，避免 RequireAuth 把 /workbench/:sessionId 记进 from
                navigate('/login', { replace: true, state: {} })
              }}
            >
              退出
            </Button>
          </Flex>
        </Space>
      </Header>

      <Content style={{ minHeight: 0 }}>
        <Outlet />
      </Content>
    </Layout>
  )
}
