import { AETHER_API_ORIGIN, TOKEN_STORAGE_KEY } from '@/shared/config/env'
import type { ApiErrorBody } from '@/shared/api/types'

export class ApiError extends Error {
  status: number
  body?: ApiErrorBody

  constructor(status: number, message: string, body?: ApiErrorBody) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
  skipAuth?: boolean
}

function getToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export async function httpClient<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, skipAuth, headers: initHeaders, ...rest } = options
  const headers = new Headers(initHeaders)

  if (body !== undefined && !(body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  headers.set('Accept', 'application/json')

  if (!skipAuth) {
    const token = getToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  const url = path.startsWith('http') ? path : `${AETHER_API_ORIGIN}${path}`
  const response = await fetch(url, {
    ...rest,
    headers,
    body: body === undefined || body instanceof FormData ? (body as BodyInit | undefined) : JSON.stringify(body),
  })

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  let data: unknown = undefined
  if (text) {
    try {
      data = JSON.parse(text) as unknown
    } catch {
      data = text
    }
  }

  if (!response.ok) {
    const errBody = (typeof data === 'object' && data !== null ? data : undefined) as ApiErrorBody | undefined
    if (response.status === 401 && !skipAuth) {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login')
      }
    }
    throw new ApiError(response.status, errBody?.message || `请求失败 (${response.status})`, errBody)
  }

  return data as T
}
