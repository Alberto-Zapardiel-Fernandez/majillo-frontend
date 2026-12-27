import { post } from './client'
import { saveAccessToken } from '../auth/session'

type AuthResponse = {
  accessToken: string
}

export async function login(email: string, password: string) {
  const response = await post<AuthResponse>('/auth/login', { email, password })
  saveAccessToken(response.accessToken)
}
