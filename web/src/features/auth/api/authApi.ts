import { httpClient } from '@/shared/api/httpClient'
import type { MeResponse, TokenResponse } from '@/shared/api/types'

export function issueToken(userId: string) {
  return httpClient<TokenResponse>('/api/auth/token', {
    method: 'POST',
    skipAuth: true,
    body: { userId },
  })
}

export function fetchMe() {
  return httpClient<MeResponse>('/api/auth/me')
}
