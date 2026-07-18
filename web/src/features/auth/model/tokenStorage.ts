import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '@/shared/config/env'

export function saveSession(accessToken: string, userId: string) {
  localStorage.setItem(TOKEN_STORAGE_KEY, accessToken)
  localStorage.setItem(USER_STORAGE_KEY, userId)
}

export function clearSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(USER_STORAGE_KEY)
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function getStoredUserId() {
  return localStorage.getItem(USER_STORAGE_KEY)
}
