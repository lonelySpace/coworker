import {
  AppstoreOutlined,
  DatabaseOutlined,
  TeamOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import { Bubble, Prompts, Sender, Welcome } from '@ant-design/x'
import { useQuery } from '@tanstack/react-query'
import { App, Button, Flex, Select, Space, Tag, theme, Upload } from 'antd'
import { useEffect, useMemo, useRef, useState } from 'react'
import { fetchAgents } from '@/features/agent'
import { AssistantMarkdown } from '@/features/chat-workbench/components/AssistantMarkdown'
import { MessageAttachments } from '@/features/chat-workbench/components/MessageAttachments'
import {
  groupAdjacentToolMessages,
  ToolCallGroup,
} from '@/features/chat-workbench/components/ToolCallGroup'
import { placeToolsAfterAssistant } from '@/features/chat-workbench/components/ToolCallMessage'
import type { SendOptions, UiMessage } from '@/features/chat-workbench/hooks/useChatStream'
import { revokeLocalPreviewUrl } from '@/features/chat-workbench/model/attachmentPreviewCache'
import type { MessageAttachment } from '@/features/chat-workbench/model/messageAttachments'
import { uploadAttachment } from '@/features/conversation-list'
import { buildMcpChatPayload, fetchInstalledMcp } from '@/features/knowledge-mcp'
import { fetchPeerAgents } from '@/features/orchestration'
import { fetchAgentSkills } from '@/features/skill-store/api/skillApi'
import type { AttachmentSummary } from '@/shared/api/types'
import { BrandMark } from '@/shared/ui/BrandMark'

const SUGGESTIONS = [
  { key: '1', description: '帮我写一份简洁的会议纪要模板' },
  { key: '2', description: '总结本周工作，给出三个优先级' },
  { key: '3', description: '把这段话改得更专业，适合内部汇报' },
  { key: '4', description: '帮我拆解一个需求，并列出验收标准' },
]

type PendingFile = MessageAttachment

type ChatPanelProps = {
  agentId: string
  sessionId?: string
  messages: UiMessage[]
  streaming: boolean
  onSend: (text: string, options?: SendOptions) => void
  onStop: () => void
  /** 上传前确保已有会话（可创建空会话） */
  onEnsureSession: () => Promise<string>
}

export function ChatPanel({
  agentId,
  sessionId,
  messages,
  streaming,
  onSend,
  onStop,
  onEnsureSession,
}: ChatPanelProps) {
  const { token } = theme.useToken()
  const { message } = App.useApp()
  const empty = messages.length === 0
  const [selectedSkills, setSelectedSkills] = useState<string[]>([])
  const [selectedMcpKeys, setSelectedMcpKeys] = useState<string[]>([])
  const [selectedSubagents, setSelectedSubagents] = useState<string[]>([])
  const [skillPickerOpen, setSkillPickerOpen] = useState(false)
  const [mcpPickerOpen, setMcpPickerOpen] = useState(false)
  const [subagentPickerOpen, setSubagentPickerOpen] = useState(false)
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([])
  const [uploading, setUploading] = useState(false)
  const [localSessionId, setLocalSessionId] = useState<string | undefined>()
  const [draft, setDraft] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setLocalSessionId(sessionId)
  }, [sessionId])

  const displayItems = useMemo(() => {
    const ordered = placeToolsAfterAssistant(messages)
    return groupAdjacentToolMessages(ordered)
  }, [messages])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [displayItems, streaming])

  const effectiveSessionId = sessionId || localSessionId

  const skillsQuery = useQuery({
    queryKey: ['agent-skills', agentId],
    queryFn: () => fetchAgentSkills(agentId),
    enabled: Boolean(agentId),
  })

  const mcpQuery = useQuery({
    queryKey: ['mcp-installed', agentId],
    queryFn: () => fetchInstalledMcp(agentId),
    enabled: Boolean(agentId),
  })

  const peersQuery = useQuery({
    queryKey: ['agent-peers', agentId],
    queryFn: () => fetchPeerAgents(agentId),
    enabled: Boolean(agentId),
  })

  const agentsQuery = useQuery({
    queryKey: ['agents'],
    queryFn: fetchAgents,
    staleTime: 60_000,
  })

  const skillOptions = useMemo(
    () =>
      (skillsQuery.data?.items ?? []).map((s) => ({
        value: s.name,
        label: s.description ? `${s.name} · ${s.description}` : s.name,
      })),
    [skillsQuery.data],
  )

  const mcpOptions = useMemo(
    () =>
      (mcpQuery.data?.items ?? []).map((m) => {
        const displayName =
          typeof m.config?.name === 'string' && m.config.name ? m.config.name : m.serverKey
        return {
          value: m.serverKey,
          label: m.version ? `${displayName} · v${m.version}` : displayName,
        }
      }),
    [mcpQuery.data],
  )

  const agentNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const a of agentsQuery.data?.items ?? []) {
      map.set(a.id, a.name || a.id)
    }
    return map
  }, [agentsQuery.data])

  const subagentOptions = useMemo(
    () =>
      (peersQuery.data?.items ?? []).map((id) => {
        const name = agentNameById.get(id)
        return {
          value: id,
          label: name && name !== id ? `${name} · ${id}` : id,
        }
      }),
    [peersQuery.data, agentNameById],
  )

  const handleSend = (value: string) => {
    if (!value?.trim()) return
    const mcp = buildMcpChatPayload(selectedMcpKeys, mcpQuery.data?.items ?? [])
    onSend(value, {
      skills: selectedSkills.length > 0 ? selectedSkills : undefined,
      mcp,
      subagents: selectedSubagents.length > 0 ? selectedSubagents : undefined,
      attachments: pendingFiles.length > 0 ? pendingFiles : undefined,
      sessionId: effectiveSessionId,
    })
    setPendingFiles([])
    setDraft('')
  }

  const handleUpload = async (file: File) => {
    setUploading(true)
    try {
      const sid = effectiveSessionId || (await onEnsureSession())
      setLocalSessionId(sid)
      const uploaded: AttachmentSummary = await uploadAttachment(agentId, sid, file)
      const localPreviewUrl = file.type.startsWith('image/')
        ? URL.createObjectURL(file)
        : undefined
      setPendingFiles((prev) => [
        ...prev,
        {
          id: uploaded.id,
          name: uploaded.originalName,
          contentType: uploaded.contentType || file.type || undefined,
          sizeBytes: uploaded.sizeBytes,
          localPreviewUrl,
        },
      ])
      message.success(`已上传 ${uploaded.originalName}`)
    } catch (err) {
      message.error(err instanceof Error ? err.message : '上传失败')
    } finally {
      setUploading(false)
    }
    return false
  }

  return (
    <Flex vertical style={{ height: '100%', minHeight: 0 }}>
      <div style={{ flex: 1, overflow: 'auto', padding: '24px 32px' }}>
        {empty ? (
          <Flex vertical align="center" gap={24} style={{ marginTop: 56 }}>
            <Welcome
              icon={<BrandMark size={56} />}
              title="你好，我是你的 Coworker"
              description="描述任务即可，也可上传文件或选择技能"
              styles={{
                title: { fontSize: 28, fontWeight: 600 },
                description: { color: token.colorTextSecondary },
              }}
            />
            <Prompts
              items={SUGGESTIONS.map((item) => ({
                ...item,
                styles: {
                  item: {
                    width: 300,
                    background: '#fff',
                    border: '1px solid #e8ecf3',
                    borderRadius: 12,
                  },
                },
              }))}
              wrap
              styles={{
                list: {
                  maxWidth: 640,
                  width: '100%',
                  margin: '0 auto',
                  justifyContent: 'center',
                },
              }}
              onItemClick={(info) => {
                const text = info.data.description
                if (typeof text === 'string') handleSend(text)
              }}
            />
          </Flex>
        ) : (
          <Flex
            vertical
            gap={12}
            style={{ maxWidth: 860, margin: '0 auto', width: '100%' }}
          >
            {displayItems.map((item) => {
              if (item.type === 'toolGroup') {
                return <ToolCallGroup key={item.key} messages={item.messages} />
              }
              const m = item.message as UiMessage
              if (m.role === 'user') {
                return (
                  <Bubble
                    key={m.key}
                    placement="end"
                    content={m.content}
                    contentRender={(content) => {
                      const text = typeof content === 'string' ? content : ''
                      return (
                        <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                          {text}
                          {m.attachments?.length ? (
                            <div style={{ marginTop: text ? 8 : 0 }}>
                              <MessageAttachments
                                items={m.attachments}
                                agentId={agentId}
                                sessionId={effectiveSessionId}
                                tone="user"
                              />
                            </div>
                          ) : null}
                        </div>
                      )
                    }}
                    // 对齐 Bubble.List：满宽 + 左侧留白，避免 shrink-to-fit 把短句挤换行
                    style={{ width: '100%', alignSelf: 'stretch', boxSizing: 'border-box' }}
                    styles={{
                      root: { paddingInlineStart: '15%' },
                      content: { maxWidth: '100%', width: 'fit-content' },
                    }}
                  />
                )
              }
              if (m.role === 'system') {
                return (
                  <Bubble
                    key={m.key}
                    placement="start"
                    variant="borderless"
                    content={m.content}
                    style={{ width: '100%', alignSelf: 'stretch', boxSizing: 'border-box' }}
                  />
                )
              }
              const waitingFirstToken = Boolean(m.loading) && !m.content
              return (
                <Bubble
                  key={m.key}
                  placement="start"
                  loading={waitingFirstToken}
                  content={waitingFirstToken ? '' : m.content}
                  contentRender={(content) => {
                    const text = typeof content === 'string' ? content : ''
                    if (!text && !m.loading) return null
                    return (
                      <AssistantMarkdown content={text} streaming={Boolean(m.loading)} />
                    )
                  }}
                  style={{ width: '100%', alignSelf: 'stretch', boxSizing: 'border-box' }}
                  styles={{
                    root: { paddingInlineEnd: '15%' },
                    content: { maxWidth: '100%', width: 'fit-content' },
                  }}
                />
              )
            })}
            <div ref={messagesEndRef} />
          </Flex>
        )}
      </div>

      <div style={{ padding: '12px 32px 24px', maxWidth: 920, width: '100%', margin: '0 auto' }}>
        {(selectedSkills.length > 0 ||
          selectedMcpKeys.length > 0 ||
          selectedSubagents.length > 0 ||
          pendingFiles.length > 0) && (
          <Space size={[4, 8]} wrap style={{ marginBottom: 8 }}>
            {selectedSkills.map((name) => (
              <Tag
                key={`skill-${name}`}
                closable
                onClose={() => setSelectedSkills((prev) => prev.filter((s) => s !== name))}
              >
                技能 · {name}
              </Tag>
            ))}
            {selectedMcpKeys.map((key) => (
              <Tag
                key={`mcp-${key}`}
                color="blue"
                closable
                onClose={() => setSelectedMcpKeys((prev) => prev.filter((k) => k !== key))}
              >
                知识库 · {key}
              </Tag>
            ))}
            {selectedSubagents.map((id) => (
              <Tag
                key={`sub-${id}`}
                color="purple"
                closable
                onClose={() => setSelectedSubagents((prev) => prev.filter((x) => x !== id))}
              >
                协作 · {agentNameById.get(id) || id}
              </Tag>
            ))}
            {pendingFiles.map((file) => (
              <Tag
                key={file.id}
                closable
                onClose={() => {
                  revokeLocalPreviewUrl(file.localPreviewUrl)
                  setPendingFiles((prev) => prev.filter((f) => f.id !== file.id))
                }}
              >
                {file.name}
              </Tag>
            ))}
          </Space>
        )}

        <Sender
          className="coworker-sender"
          loading={streaming}
          value={draft}
          onChange={setDraft}
          onSubmit={handleSend}
          onCancel={onStop}
          onPasteFile={(files) => {
            const file = files?.[0]
            if (file) void handleUpload(file)
          }}
          placeholder="描述任务即可，也可上传文件、选择技能、知识库或协作员工"
          autoSize={{ minRows: 2, maxRows: 8 }}
          styles={{
            root: {
              border: '1px solid #e8ecf3',
              boxShadow: 'none',
              background: '#fff',
            },
            input: {
              border: 'none',
              boxShadow: 'none',
            },
          }}
          footer={() => (
            <Space wrap>
              <div style={{ position: 'relative' }}>
                <Select
                  mode="multiple"
                  allowClear
                  open={skillPickerOpen}
                  onOpenChange={setSkillPickerOpen}
                  value={selectedSkills}
                  onChange={setSelectedSkills}
                  options={skillOptions}
                  loading={skillsQuery.isLoading}
                  maxTagCount={0}
                  popupMatchSelectWidth={320}
                  optionFilterProp="label"
                  notFoundContent={skillsQuery.isLoading ? '加载中…' : '暂无技能'}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    opacity: 0,
                    pointerEvents: 'none',
                  }}
                  getPopupContainer={(node) => node.parentElement || document.body}
                />
                <Button
                  type="default"
                  icon={<AppstoreOutlined />}
                  onClick={() => setSkillPickerOpen(true)}
                >
                  选择技能
                </Button>
              </div>
              <div style={{ position: 'relative' }}>
                <Select
                  mode="multiple"
                  allowClear
                  open={mcpPickerOpen}
                  onOpenChange={setMcpPickerOpen}
                  value={selectedMcpKeys}
                  onChange={setSelectedMcpKeys}
                  options={mcpOptions}
                  loading={mcpQuery.isLoading}
                  maxTagCount={0}
                  popupMatchSelectWidth={320}
                  optionFilterProp="label"
                  notFoundContent={mcpQuery.isLoading ? '加载中…' : '暂无已安装知识库'}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    opacity: 0,
                    pointerEvents: 'none',
                  }}
                  getPopupContainer={(node) => node.parentElement || document.body}
                />
                <Button
                  type="default"
                  icon={<DatabaseOutlined />}
                  onClick={() => setMcpPickerOpen(true)}
                >
                  选择知识库
                </Button>
              </div>
              <div style={{ position: 'relative' }}>
                <Select
                  mode="multiple"
                  allowClear
                  open={subagentPickerOpen}
                  onOpenChange={setSubagentPickerOpen}
                  value={selectedSubagents}
                  onChange={setSelectedSubagents}
                  options={subagentOptions}
                  loading={peersQuery.isLoading}
                  maxTagCount={0}
                  popupMatchSelectWidth={320}
                  optionFilterProp="label"
                  notFoundContent={
                    peersQuery.isLoading ? '加载中…' : '暂无可用协作员工（peers）'
                  }
                  style={{
                    position: 'absolute',
                    inset: 0,
                    opacity: 0,
                    pointerEvents: 'none',
                  }}
                  getPopupContainer={(node) => node.parentElement || document.body}
                />
                <Button
                  type="default"
                  icon={<TeamOutlined />}
                  onClick={() => setSubagentPickerOpen(true)}
                >
                  选择协作
                </Button>
              </div>
              <Upload
                beforeUpload={(file) => {
                  void handleUpload(file)
                  return false
                }}
                showUploadList={false}
                multiple={false}
                disabled={uploading || streaming}
              >
                <Button icon={<UploadOutlined />} loading={uploading}>
                  上传文件
                </Button>
              </Upload>
            </Space>
          )}
        />
      </div>
    </Flex>
  )
}
