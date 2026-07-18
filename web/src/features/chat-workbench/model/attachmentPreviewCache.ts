import { fetchAttachmentContent } from '@/features/conversation-list'

/** 会话内附件 blob URL 缓存，避免重复拉取 */
const cache = new Map<string, string>()
const inflight = new Map<string, Promise<string>>()

function cacheKey(agentId: string, sessionId: string, attachmentId: string) {
  return `${agentId}:${sessionId}:${attachmentId}`
}

export async function resolveAttachmentPreviewUrl(params: {
  agentId: string
  sessionId: string
  attachmentId: string
  localPreviewUrl?: string
}): Promise<string> {
  const { agentId, sessionId, attachmentId, localPreviewUrl } = params
  if (localPreviewUrl) return localPreviewUrl

  const key = cacheKey(agentId, sessionId, attachmentId)
  const hit = cache.get(key)
  if (hit) return hit

  const pending = inflight.get(key)
  if (pending) return pending

  const task = fetchAttachmentContent(agentId, sessionId, attachmentId)
    .then((blob) => {
      const url = URL.createObjectURL(blob)
      cache.set(key, url)
      inflight.delete(key)
      return url
    })
    .catch((err) => {
      inflight.delete(key)
      throw err
    })

  inflight.set(key, task)
  return task
}

export function revokeLocalPreviewUrl(url?: string) {
  if (url?.startsWith('blob:')) {
    URL.revokeObjectURL(url)
  }
}
