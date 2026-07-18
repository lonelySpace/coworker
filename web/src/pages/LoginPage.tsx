import { App, Button, Card, Form, Input, Typography } from 'antd'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/features/auth'
import { ApiError } from '@/shared/api/httpClient'
import { BrandMark } from '@/shared/ui/BrandMark'

type LoginForm = {
  userId: string
}

/** 登录后回跳：工作台带 sessionId 的旧 URL 一律回到干净入口，避免退出再登仍进失效会话 */
function resolvePostLoginPath(from?: string) {
  if (!from || from === '/login') return '/workbench'
  if (from.startsWith('/workbench/')) return '/workbench'
  return from
}

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { message } = App.useApp()
  const from = resolvePostLoginPath((location.state as { from?: string } | null)?.from)

  if (isAuthenticated) {
    return <Navigate to={from} replace />
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: 'linear-gradient(160deg, #eef4ff 0%, #f7f8fc 45%, #ffffff 100%)',
        padding: 24,
      }}
    >
      <Card style={{ width: 400, boxShadow: '0 12px 40px rgba(40,70,140,0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <BrandMark size={36} />
          <Typography.Title level={3} style={{ margin: 0 }}>
            登录 AI 智能平台
          </Typography.Title>
        </div>
        <Typography.Paragraph type="secondary">
          使用 Aether 用户标识登录（对接 `POST /api/auth/token`）。
        </Typography.Paragraph>
        <Form<LoginForm>
          layout="vertical"
          initialValues={{ userId: 'demo' }}
          onFinish={async (values) => {
            try {
              await login(values.userId)
              message.success('登录成功')
              navigate(from, { replace: true })
            } catch (err) {
              const msg = err instanceof ApiError ? err.message : '登录失败，请确认后端已启动'
              message.error(msg)
            }
          }}
        >
          <Form.Item
            label="用户 ID"
            name="userId"
            rules={[{ required: true, message: '请输入 userId' }]}
          >
            <Input placeholder="例如 demo" autoFocus />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large">
            登录
          </Button>
        </Form>
      </Card>
    </div>
  )
}
