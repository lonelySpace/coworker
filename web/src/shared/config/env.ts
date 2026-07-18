export const TOKEN_STORAGE_KEY = 'coworker.accessToken'
export const USER_STORAGE_KEY = 'coworker.userId'
export const DEFAULT_AGENT_STORAGE_KEY = 'coworker.agentId'

/**
 * Aether API 基址。
 * - 开发：默认直连 `http://127.0.0.1:8090`（REST + 流式均不经 Vite 代理）
 * - 生产：空字符串，走同域 `/api`（由 Nginx 反代）
 * - 可用 `VITE_AETHER_ORIGIN` 覆盖
 */
export const AETHER_API_ORIGIN =
  import.meta.env.VITE_AETHER_ORIGIN ||
  (import.meta.env.DEV ? 'http://127.0.0.1:8090' : '')
