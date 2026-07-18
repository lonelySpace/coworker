export type MessageAttachment = {
  id: string
  name: string
  contentType?: string
  sizeBytes?: number
  /** 本地上传时的 blob URL，优先于服务端拉取 */
  localPreviewUrl?: string
}

const MARKER = '[Attachments]'
const LINE_RE = /^- (.+?) \(id=([^,]+), type=([^,]*), bytes=(\d+)\)\s*$/

/** 从后端拼接的用户消息中拆出正文与附件元数据，并去掉 vision/二进制说明与内联正文。 */
export function splitUserMessageContent(content: string): {
  text: string
  attachments: MessageAttachment[]
} {
  const raw = content ?? ''
  const markerIdx = raw.indexOf(MARKER)
  if (markerIdx < 0) {
    return { text: raw, attachments: [] }
  }

  const text = raw.slice(0, markerIdx).replace(/\s+$/, '')
  const rest = raw.slice(markerIdx + MARKER.length)
  const attachments: MessageAttachment[] = []
  let inFence = false

  for (const line of rest.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) continue
    if (trimmed.startsWith('```')) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    if (trimmed.startsWith('(image inlined') || trimmed.startsWith('(binary file')) {
      continue
    }
    const m = trimmed.match(LINE_RE)
    if (m) {
      attachments.push({
        name: m[1],
        id: m[2],
        contentType: m[3] || undefined,
        sizeBytes: Number(m[4]),
      })
    }
  }

  return { text, attachments }
}

export function formatFileSize(bytes?: number): string {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function isImageContentType(contentType?: string, name?: string): boolean {
  if (contentType?.startsWith('image/')) return true
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name || '')
}
