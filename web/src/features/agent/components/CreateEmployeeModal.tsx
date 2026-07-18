import { useQuery } from '@tanstack/react-query'
import { AutoComplete, Form, Input, Modal, Select, Typography } from 'antd'
import { useEffect, useMemo } from 'react'
import type { CreateAgentBody } from '@/features/agent/api/agentApi'
import { fetchMarketMcp } from '@/features/knowledge-mcp'
import { fetchMarketSkills } from '@/features/skill-store'

export type CreateEmployeeFormValues = {
  id: string
  name: string
  description?: string
  modelId: string
  sysPrompt?: string
  skillIds?: string[]
  mcpIds?: string[]
}

type CreateEmployeeModalProps = {
  open: boolean
  confirmLoading?: boolean
  modelSuggestions?: string[]
  onCancel: () => void
  onSubmit: (values: CreateEmployeeFormValues) => void
}

export function CreateEmployeeModal({
  open,
  confirmLoading,
  modelSuggestions = [],
  onCancel,
  onSubmit,
}: CreateEmployeeModalProps) {
  const [form] = Form.useForm<CreateEmployeeFormValues>()

  const skillsQuery = useQuery({
    queryKey: ['market-skills'],
    queryFn: fetchMarketSkills,
    enabled: open,
  })

  const mcpQuery = useQuery({
    queryKey: ['market-mcp'],
    queryFn: fetchMarketMcp,
    enabled: open,
  })

  const modelOptions = useMemo(() => {
    const set = new Set(modelSuggestions.filter(Boolean))
    return [...set].map((value) => ({ value }))
  }, [modelSuggestions])

  useEffect(() => {
    // destroyOnHidden 关闭时 Form 已卸载，此时勿 resetFields
    if (!open) return
    form.setFieldsValue({
      skillIds: [],
      mcpIds: [],
      modelId: modelSuggestions[0] || undefined,
    })
  }, [open, form, modelSuggestions])

  return (
    <Modal
      title="新建 AI 员工"
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      confirmLoading={confirmLoading}
      width={640}
      destroyOnHidden
      okText="创建"
    >
      <Form
        form={form}
        layout="vertical"
        style={{ marginTop: 12 }}
        onFinish={onSubmit}
        initialValues={{
          skillIds: [],
          mcpIds: [],
          modelId: modelSuggestions[0],
        }}
      >
        <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
          先填写基本信息，再按需勾选要安装的技能与知识库（MCP）。
        </Typography.Text>

        <Form.Item
          name="id"
          label="员工 ID"
          rules={[
            { required: true, message: '请输入 ID' },
            {
              pattern: /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,62}$/,
              message: '需匹配字母数字开头，2–63 位，仅含字母数字_-',
            },
          ]}
        >
          <Input placeholder="例如 office-assistant" />
        </Form.Item>

        <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
          <Input placeholder="办公助手" />
        </Form.Item>

        <Form.Item name="description" label="描述">
          <Input.TextArea rows={2} placeholder="简要说明职责与能力" />
        </Form.Item>

        <Form.Item
          name="modelId"
          label="模型"
          rules={[{ required: true, message: '请指定 modelId' }]}
          extra="后端必填；可从已有员工模型中选择，也可手动输入"
        >
          <AutoComplete
            options={modelOptions}
            placeholder="例如 ark:doubao-seed-2-1-turbo-260628"
            filterOption={(input, option) =>
              String(option?.value ?? '')
                .toLowerCase()
                .includes(input.toLowerCase())
            }
          />
        </Form.Item>

        <Form.Item name="sysPrompt" label="系统提示词">
          <Input.TextArea rows={3} placeholder="可选，定义员工人设与行为边界" />
        </Form.Item>

        <Form.Item name="skillIds" label="安装技能">
          <Select
            mode="multiple"
            allowClear
            placeholder={skillsQuery.isLoading ? '加载市场技能…' : '从技能商店选择'}
            options={(skillsQuery.data?.items ?? []).map((s) => ({
              value: s.id,
              label: s.name || s.id,
            }))}
            optionFilterProp="label"
            maxTagCount="responsive"
          />
        </Form.Item>

        <Form.Item name="mcpIds" label="安装知识库（MCP）">
          <Select
            mode="multiple"
            allowClear
            placeholder={mcpQuery.isLoading ? '加载知识库…' : '从知识库市场选择'}
            options={(mcpQuery.data?.items ?? []).map((m) => ({
              value: m.id,
              label: m.name || m.id,
            }))}
            optionFilterProp="label"
            maxTagCount="responsive"
          />
        </Form.Item>
      </Form>
    </Modal>
  )
}

export function toCreateAgentBody(values: CreateEmployeeFormValues): CreateAgentBody {
  return {
    id: values.id.trim(),
    name: values.name.trim(),
    description: values.description?.trim() || undefined,
    modelId: values.modelId.trim(),
    sysPrompt: values.sysPrompt?.trim() || undefined,
    enabled: true,
  }
}
