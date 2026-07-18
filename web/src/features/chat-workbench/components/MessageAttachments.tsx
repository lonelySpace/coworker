import { FileImageOutlined, FileOutlined, PaperClipOutlined } from '@ant-design/icons'
import { Flex, Image, Spin, Typography } from 'antd'
import { useEffect, useState } from 'react'
import { resolveAttachmentPreviewUrl } from '@/features/chat-workbench/model/attachmentPreviewCache'
import {
  formatFileSize,
  isImageContentType,
  type MessageAttachment,
} from '@/features/chat-workbench/model/messageAttachments'

type MessageAttachmentsProps = {
  items: MessageAttachment[]
  agentId?: string
  sessionId?: string
  /** 用户气泡用浅色底，助手侧可用默认 */
  tone?: 'user' | 'default'
}

function AttachmentThumb({
  file,
  agentId,
  sessionId,
  tone,
}: {
  file: MessageAttachment
  agentId?: string
  sessionId?: string
  tone: 'user' | 'default'
}) {
  const image = isImageContentType(file.contentType, file.name)
  const size = formatFileSize(file.sizeBytes)
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(file.localPreviewUrl)
  const [loading, setLoading] = useState(Boolean(image && !file.localPreviewUrl && agentId && sessionId))
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!image) return
    if (file.localPreviewUrl) {
      setPreviewUrl(file.localPreviewUrl)
      setLoading(false)
      setFailed(false)
      return
    }
    if (!agentId || !sessionId || !file.id) {
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setFailed(false)
    void resolveAttachmentPreviewUrl({
      agentId,
      sessionId,
      attachmentId: file.id,
    })
      .then((url) => {
        if (!cancelled) {
          setPreviewUrl(url)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true)
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [image, file.id, file.localPreviewUrl, agentId, sessionId])

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 10px',
        borderRadius: 10,
        border: tone === 'user' ? '1px solid rgba(59,111,245,0.22)' : '1px solid #eef0f4',
        background: tone === 'user' ? 'rgba(255,255,255,0.72)' : '#f7f9fc',
        maxWidth: 360,
        minWidth: 0,
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 8,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          overflow: 'hidden',
          background: image ? 'rgba(22,119,255,0.08)' : 'rgba(0,0,0,0.04)',
          color: image ? '#1677ff' : '#667085',
          fontSize: 20,
        }}
      >
        {image && previewUrl && !failed ? (
          <Image
            src={previewUrl}
            alt={file.name}
            width={56}
            height={56}
            style={{ objectFit: 'cover', display: 'block' }}
            preview={{ mask: '预览' }}
          />
        ) : image && loading ? (
          <Spin size="small" />
        ) : image ? (
          <FileImageOutlined />
        ) : (
          <FileOutlined />
        )}
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <Typography.Text
          ellipsis
          strong
          style={{ display: 'block', fontSize: 13, lineHeight: 1.3 }}
        >
          {file.name}
        </Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: 11 }}>
          <PaperClipOutlined style={{ marginRight: 4 }} />
          {image ? (failed ? '图片（预览失败）' : '图片 · 点击预览') : file.contentType || '文件'}
          {size ? ` · ${size}` : ''}
        </Typography.Text>
      </div>
    </div>
  )
}

export function MessageAttachments({
  items,
  agentId,
  sessionId,
  tone = 'default',
}: MessageAttachmentsProps) {
  if (!items.length) return null

  return (
    <Flex vertical gap={6} style={{ minWidth: 0 }}>
      {items.map((file) => (
        <AttachmentThumb
          key={file.id || file.name}
          file={file}
          agentId={agentId}
          sessionId={sessionId}
          tone={tone}
        />
      ))}
    </Flex>
  )
}
