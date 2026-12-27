import { get, post } from './client'
import { clearAccessToken, saveAccessToken } from '../auth/session'

type AuthResponse = {
  accessToken: string
}

export async function login(email: string, password: string) {
  clearAccessToken()
  const response = await post<AuthResponse>('/auth/login', { email, password })
  saveAccessToken(response.accessToken)
}

export async function refreshSession() {
  const response = await post<AuthResponse>('/auth/refresh')
  saveAccessToken(response.accessToken)
}

export async function loginWithGoogle(idToken: string) {
  clearAccessToken()
  const response = await post<AuthResponse>('/auth/google', { idToken })
  saveAccessToken(response.accessToken)
}

export function validateSession() {
  return get<void>('/auth/session')
}

export async function logout() {
  try {
    await post<void>('/auth/logout')
  } finally {
    clearAccessToken()
  }
}
