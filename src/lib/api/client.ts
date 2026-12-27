import { getAccessToken } from '../auth/session'

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1'

export async function post<T>(path: string, body?: unknown): Promise<T> {
  const token = getAccessToken()
  const response = await fetch(`${apiUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'include',
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`)
  }

  return response.json() as Promise<T>
}
