import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App, Layout, Spin, Typography } from 'antd'
import type { ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAgents } from '@/features/agent'
import {
  ConversationPanel,
  createSession,
  deleteSession,
  fetchSessions,
  resetSession,
  type ResourceKey,
} from '@/features/conversation-list'

const { Sider, Content } = Layout

type WorkbenchShellProps = {
  children: ReactNode
  activeResource?: ResourceKey | null
  /** 工作台页可传入，用于清空本地消息等 */
  onAfterResetSession?: (sessionId: string) => void
  onAfterDeleteSession?: (sessionId: string) => void
  onBeforeNewChat?: () => void
  onBeforeSelectSession?: () => void
}

export function WorkbenchShell({
  children,
  activeResource = null,
  onAfterResetSession,
  onAfterDeleteSession,
  onBeforeNewChat,
  onBeforeSelectSession,
}: WorkbenchShellProps) {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { message, modal } = App.useApp()
  const { agentId, isLoading: agentsLoading } = useAgents()

  const sessionsQuery = useQuery({
    queryKey: ['sessions', agentId],
    queryFn: () => fetchSessions(agentId),
    enabled: Boolean(agentId),
    staleTime: 60_000,
  })

  const resetMutation = useMutation({
    mutationFn: (sid: string) => resetSession(agentId, sid),
    onSuccess: async (_, sid) => {
      message.success('已清空对话')
      await queryClient.invalidateQueries({ queryKey: ['messages', agentId, sid] })
      await queryClient.invalidateQueries({ queryKey: ['sessions', agentId] })
      onAfterResetSession?.(sid)
    },
    onError: (err: Error) => message.error(err.message || '清空失败'),
  })

  const deleteMutation = useMutation({
    mutationFn: (sid: string) => deleteSession(agentId, sid),
    onSuccess: async (_, sid) => {
      message.success('会话已删除')
      await queryClient.invalidateQueries({ queryKey: ['sessions', agentId] })
      onAfterDeleteSession?.(sid)
      if (sid === sessionId) {
        navigate('/workbench', { replace: true })
      }
    },
    onError: (err: Error) => message.error(err.message || '删除失败'),
  })

  const handleNewChat = async () => {
    try {
      onBeforeNewChat?.()
      const created = await createSession(agentId)
      navigate(`/workbench/${created.id}`)
      await queryClient.invalidateQueries({ queryKey: ['sessions', agentId] })
    } catch (err) {
      message.error(err instanceof Error ? err.message : '创建会话失败')
    }
  }

  if (agentsLoading) {
    return (
      <div style={{ padding: 48, textAlign: 'center' }}>
        <Spin />
      </div>
    )
  }

  if (!agentId) {
    return (
      <div style={{ padding: 48 }}>
        <Typography.Title level={4}>暂无可用 Agent</Typography.Title>
        <Typography.Paragraph type="secondary">
          请先在后端注册 Agent，或打开「数字员工管理中心」创建。
        </Typography.Paragraph>
      </div>
    )
  }

  return (
    <Layout style={{ height: 'calc(100vh - 56px)', background: 'transparent' }}>
      <Sider
        width={280}
        theme="light"
        style={{
          background: '#fff',
          borderRight: '1px solid #eef0f4',
          padding: '16px 12px',
          overflow: 'hidden',
        }}
      >
        <ConversationPanel
          sessions={sessionsQuery.data?.items ?? []}
          activeSessionId={sessionId}
          activeResource={activeResource}
          loading={sessionsQuery.isLoading}
          onNewChat={() => void handleNewChat()}
          onSelect={(id) => {
            onBeforeSelectSession?.()
            navigate(`/workbench/${id}`)
          }}
          onResetSession={(id) => resetMutation.mutate(id)}
          onDeleteSession={(id) => {
            modal.confirm({
              title: '删除会话？',
              content: '将删除会话、消息与附件，且不可恢复。',
              okType: 'danger',
              onOk: () => deleteMutation.mutateAsync(id),
            })
          }}
        />
      </Sider>
      <Content style={{ background: '#f7f9fc', minWidth: 0, overflow: 'auto' }}>{children}</Content>
    </Layout>
  )
}
