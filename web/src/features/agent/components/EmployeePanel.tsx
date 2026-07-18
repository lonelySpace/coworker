import { PlusOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App, Button, Empty, Flex, Spin, Typography } from 'antd'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createAgent, deleteAgent, fetchAgents } from '@/features/agent/api/agentApi'
import {
  CreateEmployeeModal,
  toCreateAgentBody,
  type CreateEmployeeFormValues,
} from '@/features/agent/components/CreateEmployeeModal'
import { EmployeeCard } from '@/features/agent/components/EmployeeCard'
import { useAgents } from '@/features/agent/hooks/useAgents'
import { installMarketMcp } from '@/features/knowledge-mcp'
import { installMarketSkill } from '@/features/skill-store'

export function EmployeePanel() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { message, modal } = App.useApp()
  const { setAgentId } = useAgents()
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)

  const query = useQuery({
    queryKey: ['agents'],
    queryFn: fetchAgents,
  })

  const agents = query.data?.items ?? []

  const modelSuggestions = useMemo(
    () =>
      [...new Set(agents.map((a) => a.modelId).filter((v): v is string => Boolean(v?.trim())))],
    [agents],
  )

  const deleteMutation = useMutation({
    mutationFn: (agentId: string) => deleteAgent(agentId),
    onSuccess: () => {
      message.success('已删除')
      void queryClient.invalidateQueries({ queryKey: ['agents'] })
    },
    onError: (err: Error) => message.error(err.message || '删除失败'),
  })

  const handleCreate = async (values: CreateEmployeeFormValues) => {
    setCreating(true)
    try {
      const created = await createAgent(toCreateAgentBody(values))
      const skillIds = values.skillIds ?? []
      const mcpIds = values.mcpIds ?? []
      const failures: string[] = []

      for (const skillId of skillIds) {
        try {
          await installMarketSkill(created.id, skillId)
        } catch (err) {
          failures.push(`技能 ${skillId}: ${err instanceof Error ? err.message : '安装失败'}`)
        }
      }
      for (const mcpId of mcpIds) {
        try {
          await installMarketMcp(created.id, mcpId)
        } catch (err) {
          failures.push(`知识库 ${mcpId}: ${err instanceof Error ? err.message : '安装失败'}`)
        }
      }

      void queryClient.invalidateQueries({ queryKey: ['agents'] })
      setOpen(false)

      if (failures.length === 0) {
        message.success(
          skillIds.length + mcpIds.length > 0 ? '员工已创建，技能与知识库已安装' : '员工已创建',
        )
      } else {
        message.warning(`员工已创建，但部分安装失败（${failures.length}）`)
        modal.warning({
          title: '部分资源安装失败',
          content: (
            <ul style={{ paddingLeft: 18, margin: 0 }}>
              {failures.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          ),
        })
      }
    } catch (err) {
      message.error(err instanceof Error ? err.message : '创建失败')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div style={{ padding: '20px 28px 32px', maxWidth: 1280, margin: '0 auto' }}>
      <Flex align="flex-start" justify="space-between" gap={16} style={{ marginBottom: 20 }}>
        <div>
          <Typography.Title level={3} style={{ margin: '0 0 6px', fontSize: 22 }}>
            数字员工管理中心
          </Typography.Title>
          <Typography.Text type="secondary">
            以卡片管理数字员工；创建时可一并安装技能与知识库。
          </Typography.Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>
          新建员工
        </Button>
      </Flex>

      {query.isLoading ? (
        <div style={{ padding: 48, textAlign: 'center' }}>
          <Spin />
        </div>
      ) : agents.length === 0 ? (
        <Empty description="暂无员工，点击右上角新建" />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 16,
          }}
        >
          {agents.map((agent) => (
            <EmployeeCard
              key={agent.id}
              agent={agent}
              deleteLoading={deleteMutation.isPending && deleteMutation.variables === agent.id}
              onOpenWorkbench={(id) => {
                setAgentId(id)
                // 清掉旧 session，避免仍挂在上一名员工的会话上
                navigate('/workbench', { replace: true })
              }}
              onDelete={(id) => deleteMutation.mutate(id)}
            />
          ))}
        </div>
      )}

      <CreateEmployeeModal
        open={open}
        confirmLoading={creating}
        modelSuggestions={modelSuggestions}
        onCancel={() => setOpen(false)}
        onSubmit={(v) => void handleCreate(v)}
      />
    </div>
  )
}
